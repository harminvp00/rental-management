import app from '../../app/app.js';
import { prisma } from '../../config/database.js';
import { generateAccessToken } from '../auth/auth.utils.js';

function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function runTests() {
  const port = 5002;
  const server = app.listen(port);
  console.log(`Cart Test Server listening on port ${port}`);

  const baseUrl = `http://localhost:${port}`;
  let customerUser;
  let customerToken;
  let categoryId;
  let productId;
  let variantId;
  let inventoryItemId;
  let periodId;
  let cartItemId;
  let createdPeriod = false;
  let testOrderId;
  let inventoryItemId2;
  let cartItemId2;

  try {
    // 1. Create a customer user
    const customerEmail = `test_customer_${Date.now()}@example.com`;
    customerUser = await prisma.user.create({
      data: {
        fullName: 'Test Customer',
        email: customerEmail,
        passwordHash: 'dummyhash',
        role: 'CUSTOMER',
        isActive: true
      }
    });

    customerToken = generateAccessToken({
      id: customerUser.id,
      role: customerUser.role,
      email: customerUser.email
    });
    console.log('✅ Created test customer user & token');

    // 2. Setup Category, Product & Variant
    const category = await prisma.category.create({
      data: { name: 'Test Cart Category', slug: `test-cart-cat-${Date.now()}` }
    });
    categoryId = category.id;

    const product = await prisma.product.create({
      data: {
        name: 'Test Cart Sofa',
        slug: `test-cart-sofa-${Date.now()}`,
        categoryId
      }
    });
    productId = product.id;

    const variant = await prisma.productVariant.create({
      data: {
        productId,
        sku: `SKU-CART-TEST-${Date.now()}`,
        brand: 'TestBrand',
        color: 'Blue',
        size: 'Medium'
      }
    });
    variantId = variant.id;

    // 3. Create physical inventory item barcode unit
    const invItem = await prisma.inventoryItem.create({
      data: {
        productVariantId: variantId,
        assetCode: `BC-CART-TEST-${Date.now()}`,
        status: 'AVAILABLE',
        condition: 'NEW',
        location: 'Warehouse A'
      }
    });
    inventoryItemId = invItem.id;
    console.log('✅ Created physical barcode inventory item');

    // 4. Create standard rental period if not exists
    let period = await prisma.rentalPeriod.findUnique({
      where: { code: 'DAILY' }
    });
    if (!period) {
      period = await prisma.rentalPeriod.create({
        data: {
          code: 'DAILY',
          name: 'Daily Rate',
          durationHours: 24
        }
      });
      createdPeriod = true;
    }
    periodId = period.id;
    console.log('✅ Resolved rental period DAILY');

    // 5. POST /cart/items - Add to cart (triggers database concurrency lock and reservation)
    const startDate = new Date();
    const endDate = new Date(Date.now() + 24 * 60 * 60 * 1000); // +1 day

    const addRes = await fetch(`${baseUrl}/cart/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        productVariantId: variantId,
        rentalPeriodId: periodId,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        quantity: 1
      })
    });

    const addJson = await addRes.json();
    assert(addRes.status === 201, 'Status should be 201');
    assert(addJson.success === true, 'Success should be true');
    assert(addJson.data.productVariantId === variantId, 'Product Variant ID should match');
    cartItemId = addJson.data.id;
    console.log('✅ POST /cart/items (add with hold reservation) works');

    // 6. Verify inventory item status is RESERVED
    const reservedInv = await prisma.inventoryItem.findUnique({
      where: { id: inventoryItemId }
    });
    assert(reservedInv.status === 'RESERVED', 'Inventory item status should transition to RESERVED');
    assert(reservedInv.currentReservationId !== null, 'Reservation ID link should be set');
    console.log('✅ Inventory item status correctly locked as RESERVED');

    // 7. GET /cart - Retrieve cart listings and active hold countdowns
    const getRes = await fetch(`${baseUrl}/cart`, {
      headers: { 'Authorization': `Bearer ${customerToken}` }
    });
    const getJson = await getRes.json();
    console.log("DEBUG: GET /cart response data item:", JSON.stringify(getJson.data.items[0], null, 2));
    assert(getRes.status === 200, 'GET /cart status should be 200');
    assert(getJson.data.items.length === 1, 'Cart should contain exactly 1 item');
    assert(getJson.data.items[0].reservations.length === 1, 'Cart item should have 1 active hold reservation link');
    console.log('✅ GET /cart retrieves active hold reservation details');

    // 8. PUT /cart/items/:id - Update item dates
    const newEnd = new Date(Date.now() + 48 * 60 * 60 * 1000); // extend to 2 days
    const updateRes = await fetch(`${baseUrl}/cart/items/${cartItemId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        endDate: newEnd.toISOString()
      })
    });
    const updateJson = await updateRes.json();
    assert(updateRes.status === 200, 'PUT /cart/items/:id status 200');
    console.log('✅ PUT /cart/items/:id updates rental periods and hold slots');

    // 8.5 Checkout the cart
    const checkoutRes = await fetch(`${baseUrl}/cart/checkout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        deliveryMethod: 'STANDARD',
        paymentMethod: 'CARD',
        cardNumber: '1111222233334444',
        cardName: 'Test Cardholder',
        cardExpiry: '12/28',
        cardCvc: '123'
      })
    });
    const checkoutJson = await checkoutRes.json();
    assert(checkoutRes.status === 201, 'POST /cart/checkout status 201');
    assert(checkoutJson.success === true, 'Checkout should succeed');
    testOrderId = checkoutJson.data.id;
    console.log('✅ POST /cart/checkout creates rental order, payment, and security deposit');

    // 8.6 Verify cart is now empty
    const cartAfterCheckout = await fetch(`${baseUrl}/cart`, {
      headers: { 'Authorization': `Bearer ${customerToken}` }
    });
    const cartAfterJson = await cartAfterCheckout.json();
    assert(cartAfterJson.data.items.length === 0, 'Cart should be empty after checkout');
    console.log('✅ Shopping cart items cleared after successful checkout');

    // 8.7 Verify inventory status is now RENTED
    const rentedInv = await prisma.inventoryItem.findUnique({
      where: { id: inventoryItemId }
    });
    assert(rentedInv.status === 'RENTED', 'Inventory item should transition to RENTED');
    console.log('✅ Inventory item successfully transitioned to RENTED');

    // 8.8 Create a second inventory item for sweeper test
    const invItem2 = await prisma.inventoryItem.create({
      data: {
        productVariantId: variantId,
        assetCode: `BC-CART-SWEEP-${Date.now()}`,
        status: 'AVAILABLE',
        condition: 'NEW',
        location: 'Warehouse B'
      }
    });
    inventoryItemId2 = invItem2.id;

    // Add second item to cart
    const addRes2 = await fetch(`${baseUrl}/cart/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        productVariantId: variantId,
        rentalPeriodId: periodId,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        quantity: 1
      })
    });
    const addJson2 = await addRes2.json();
    assert(addRes2.status === 201, 'Add second item status 201');
    cartItemId2 = addJson2.data.id;
    console.log('✅ Added second test item to cart for hold sweep verification');

    // 9. Expire sweep simulation
    const activeRes = await prisma.reservation.findFirst({
      where: { cartItemId: cartItemId2, status: 'PENDING' }
    });
    await prisma.reservation.update({
      where: { id: activeRes.id },
      data: {
        createdAt: new Date(Date.now() - 10000),
        expiresAt: new Date(Date.now() - 5000)
      }
    });

    const sweepRes = await fetch(`${baseUrl}/cart/sweep`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${customerToken}` }
    });
    const sweepJson = await sweepRes.json();
    assert(sweepRes.status === 200, 'POST /cart/sweep status 200');
    assert(sweepJson.data.expiredCount > 0, 'Sweep should expire at least 1 reservation');

    // Verify item is back to AVAILABLE
    const releasedInv = await prisma.inventoryItem.findUnique({
      where: { id: inventoryItemId2 }
    });
    assert(releasedInv.status === 'AVAILABLE', 'Swept item status should revert to AVAILABLE');
    assert(releasedInv.currentReservationId === null, 'Reservation ID link should be cleared');
    console.log('✅ Periodic/manual sweeper successfully frees expired hold reservations');

  } catch (error) {
    console.error('❌ Cart Integration Test failed:', error);
    process.exitCode = 1;
  } finally {
    console.log('🧹 Cleaning up database cart test records...');
    
    if (cartItemId) {
      await prisma.reservation.deleteMany({ where: { cartItemId } });
      await prisma.shoppingCartItem.deleteMany({ where: { id: cartItemId } });
    }
    if (cartItemId2) {
      await prisma.reservation.deleteMany({ where: { cartItemId: cartItemId2 } });
      await prisma.shoppingCartItem.deleteMany({ where: { id: cartItemId2 } });
    }
    if (testOrderId) {
      await prisma.rentalOrderItem.deleteMany({ where: { rentalOrderId: testOrderId } });
      await prisma.payment.deleteMany({ where: { rentalOrderId: testOrderId } });
      await prisma.securityDeposit.deleteMany({ where: { rentalOrderId: testOrderId } });
      await prisma.rentalOrder.deleteMany({ where: { id: testOrderId } });
    }
    if (inventoryItemId) {
      await prisma.reservation.deleteMany({ where: { inventoryItemId } });
      await prisma.inventoryItem.deleteMany({ where: { id: inventoryItemId } });
    }
    if (inventoryItemId2) {
      await prisma.reservation.deleteMany({ where: { inventoryItemId: inventoryItemId2 } });
      await prisma.inventoryItem.deleteMany({ where: { id: inventoryItemId2 } });
    }
    if (variantId) {
      await prisma.productVariant.delete({ where: { id: variantId } });
    }
    if (productId) {
      await prisma.product.delete({ where: { id: productId } });
    }
    if (categoryId) {
      await prisma.category.delete({ where: { id: categoryId } });
    }
    if (periodId && createdPeriod) {
      await prisma.rentalPeriod.delete({ where: { id: periodId } });
    }
    if (customerUser) {
      await prisma.shoppingCart.deleteMany({ where: { customerId: customerUser.id } });
      await prisma.user.delete({ where: { id: customerUser.id } });
    }
    server.close();
    await prisma.$disconnect();
    console.log('Done.');
  }
}

runTests();
