import app from '../../app/app.js';
import { prisma } from '../../config/database.js';
import { generateAccessToken } from '../auth/auth.utils.js';

function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function runTests() {
  const port = 5003;
  const server = app.listen(port);
  console.log(`Quotations Test Server listening on port ${port}`);

  const baseUrl = `http://localhost:${port}`;
  let employeeUser;
  let employeeToken;
  let customerUser;
  let categoryId;
  let productId;
  let variantId;
  let inventoryItemId;
  let periodId;
  let quotationId;
  let orderId;
  let createdPeriod = false;

  try {
    // 1. Setup Employee and Customer accounts
    const uniqueEmployeeEmail = `test_emp_${Date.now()}@example.com`;
    employeeUser = await prisma.user.create({
      data: {
        fullName: 'Test Employee',
        email: uniqueEmployeeEmail,
        passwordHash: 'dummyhash',
        role: 'EMPLOYEE',
        isActive: true
      }
    });

    employeeToken = generateAccessToken({
      id: employeeUser.id,
      role: employeeUser.role,
      email: employeeUser.email
    });

    const uniqueCustomerEmail = `test_cust_quote_${Date.now()}@example.com`;
    customerUser = await prisma.user.create({
      data: {
        fullName: 'Test Quote Customer',
        email: uniqueCustomerEmail,
        passwordHash: 'dummyhash',
        role: 'CUSTOMER',
        isActive: true
      }
    });
    console.log('✅ Created test employee and customer users');

    // 2. Setup Category, Product, Variant & Barcode asset
    const category = await prisma.category.create({
      data: { name: 'Test Quote Category', slug: `test-quote-cat-${Date.now()}` }
    });
    categoryId = category.id;

    const product = await prisma.product.create({
      data: {
        name: 'Test Quote Drill',
        slug: `test-quote-drill-${Date.now()}`,
        categoryId
      }
    });
    productId = product.id;

    const variant = await prisma.productVariant.create({
      data: {
        productId,
        sku: `SKU-QUOTE-TEST-${Date.now()}`,
        brand: 'TestBrand',
        color: 'Yellow',
        size: 'Large'
      }
    });
    variantId = variant.id;

    const invItem = await prisma.inventoryItem.create({
      data: {
        productVariantId: variantId,
        assetCode: `BC-QUOTE-TEST-${Date.now()}`,
        status: 'AVAILABLE',
        condition: 'NEW',
        location: 'Aisle 4'
      }
    });
    inventoryItemId = invItem.id;

    // 3. Resolve weekly period
    let period = await prisma.rentalPeriod.findUnique({
      where: { code: 'WEEKLY' }
    });
    if (!period) {
      period = await prisma.rentalPeriod.create({
        data: {
          code: 'WEEKLY',
          name: 'Weekly Rate',
          durationHours: 168
        }
      });
      createdPeriod = true;
    }
    periodId = period.id;
    console.log('✅ Resolved rental period WEEKLY');

    // 3. POST /quotations - Create quotation draft
    const validUntil = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days from now
    
    const createRes = await fetch(`${baseUrl}/quotations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${employeeToken}`
      },
      body: JSON.stringify({
        customerId: customerUser.id,
        validUntil: validUntil.toISOString(),
        items: [
          {
            productVariantId: variantId,
            rentalPeriodId: periodId,
            quantity: 1,
            unitPrice: 450, // Negotiated custom price
            startDate: new Date().toISOString(),
            endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
          }
        ]
      })
    });

    const createJson = await createRes.json();
    assert(createRes.status === 201, 'Status code should be 201');
    assert(createJson.success === true, 'Success should be true');
    assert(createJson.data.status === 'DRAFT', 'Quotation status should default to DRAFT');
    assert(createJson.data.items[0].unitPrice === 450, 'Custom negotiated unitPrice should match');
    quotationId = createJson.data.id;
    console.log('✅ POST /quotations (create offline custom quotation) works');

    // 4. GET /quotations - List all quotation records
    const listRes = await fetch(`${baseUrl}/quotations`, {
      headers: { 'Authorization': `Bearer ${employeeToken}` }
    });
    const listJson = await listRes.json();
    assert(listRes.status === 200, 'List quotations status 200');
    assert(listJson.data.some(q => q.id === quotationId), 'Created quotation exists in list');
    console.log('✅ GET /quotations listing works');

    // 5. POST /quotations/:id/convert - Convert Quotation to Rental Order
    const convertRes = await fetch(`${baseUrl}/quotations/${quotationId}/convert`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${employeeToken}` }
    });
    const convertJson = await convertRes.json();
    assert(convertRes.status === 200, 'Convert quotation status 200');
    assert(convertJson.data.status === 'PENDING_PAYMENT', 'Order status should be PENDING_PAYMENT');
    orderId = convertJson.data.id;
    console.log('✅ POST /quotations/:id/convert successfully generates rental order');

    // 6. Verify inventory item status is now RENTED
    const rentedInv = await prisma.inventoryItem.findUnique({
      where: { id: inventoryItemId }
    });
    assert(rentedInv.status === 'RENTED', 'Inventory item status should transition to RENTED');
    console.log('✅ Inventory item successfully locked in RENTED status after quotation conversion');

  } catch (error) {
    console.error('❌ Quotations Integration Test failed:', error);
    process.exitCode = 1;
  } finally {
    console.log('🧹 Cleaning up database quotation test records...');

    if (orderId) {
      const orderItems = await prisma.rentalOrderItem.findMany({ where: { rentalOrderId: orderId } });
      const ids = orderItems.map(item => item.id);
      await prisma.penalty.deleteMany({ where: { rentalOrderItemId: { in: ids } } });
      await prisma.damageReport.deleteMany({ where: { rentalOrderItemId: { in: ids } } });
      await prisma.rentalOrderItem.deleteMany({ where: { rentalOrderId: orderId } });
      await prisma.payment.deleteMany({ where: { rentalOrderId: orderId } });
      await prisma.securityDeposit.deleteMany({ where: { rentalOrderId: orderId } });
      await prisma.rentalOrder.delete({ where: { id: orderId } });
    }
    if (quotationId) {
      await prisma.quotationItem.deleteMany({ where: { quotationId } });
      await prisma.quotation.delete({ where: { id: quotationId } });
    }
    if (inventoryItemId) {
      await prisma.reservation.deleteMany({ where: { inventoryItemId } });
      await prisma.inventoryItem.delete({ where: { id: inventoryItemId } });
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
      await prisma.user.delete({ where: { id: customerUser.id } });
    }
    if (employeeUser) {
      await prisma.user.delete({ where: { id: employeeUser.id } });
    }
    server.close();
    await prisma.$disconnect();
    console.log('Done.');
  }
}

runTests();
