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
  console.log(`Test server listening on port ${port}`);

  const baseUrl = `http://localhost:${port}`;
  
  let adminUser;
  let adminToken;
  
  let employeeUser;
  let employeeToken;

  let customerUser;
  let customerToken;
  
  let categoryId;
  let productId;
  let variantId;
  let priceListId;
  let priceListId2;
  
  const dailyPeriod = await prisma.rentalPeriod.findFirst({ where: { code: 'DAILY' } });
  const weeklyPeriod = await prisma.rentalPeriod.findFirst({ where: { code: 'WEEKLY' } });
  
  assert(dailyPeriod !== null, 'Seeded DAILY rental period should exist');
  assert(weeklyPeriod !== null, 'Seeded WEEKLY rental period should exist');
  
  try {
    // ----------------------------------------------------
    // 1. Setup users
    // ----------------------------------------------------
    adminUser = await prisma.user.create({
      data: {
        fullName: 'Test Admin User',
        email: `test_admin_${Date.now()}@example.com`,
        passwordHash: 'dummyhash',
        role: 'ADMIN',
        isActive: true
      }
    });
    adminToken = generateAccessToken({
      id: adminUser.id,
      role: adminUser.role,
      email: adminUser.email
    });

    employeeUser = await prisma.user.create({
      data: {
        fullName: 'Test Employee User',
        email: `test_emp_${Date.now()}@example.com`,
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

    customerUser = await prisma.user.create({
      data: {
        fullName: 'Test Customer User',
        email: `test_cust_${Date.now()}@example.com`,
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

    console.log('✅ Users set up (Admin, Employee, Customer)');

    // ----------------------------------------------------
    // 2. Create Catalog Data
    // ----------------------------------------------------
    const catRes = await prisma.category.create({
      data: {
        name: 'Pricing Test Tools',
        slug: `pricing-test-tools-${Date.now()}`
      }
    });
    categoryId = catRes.id;

    const prodRes = await prisma.product.create({
      data: {
        name: 'Pricing Test Hammer',
        slug: `pricing-test-hammer-${Date.now()}`,
        categoryId
      }
    });
    productId = prodRes.id;

    const variantRes = await prisma.productVariant.create({
      data: {
        sku: `SKU-PRICE-${Date.now()}`,
        productId
      }
    });
    variantId = variantRes.id;

    console.log('✅ Seed catalog records created');

    // ----------------------------------------------------
    // 3. Test GET /rental-periods
    // ----------------------------------------------------
    const periodsRes = await fetch(`${baseUrl}/rental-periods`);
    const periodsJson = await periodsRes.json();
    assert(periodsRes.status === 200, 'GET /rental-periods should return 200');
    assert(periodsJson.success === true, 'Response success should be true');
    assert(periodsJson.data.length >= 4, 'Should return at least 4 periods');
    assert(typeof periodsJson.data[0].durationHours === 'number', 'durationHours must be a number, not string');
    console.log('✅ GET /rental-periods works');

    // ----------------------------------------------------
    // 4. Authorization checks
    // ----------------------------------------------------
    // 4a. Unauthenticated access gets 401
    const unauthGetRes = await fetch(`${baseUrl}/price-lists`);
    assert(unauthGetRes.status === 401, 'Unauthenticated get should return 401');
    
    // 4b. Customer gets 403 on listing
    const customerGetRes = await fetch(`${baseUrl}/price-lists`, {
      headers: { 'Authorization': `Bearer ${customerToken}` }
    });
    assert(customerGetRes.status === 403, 'Customer should get 403 on GET /price-lists');

    // 4c. Employee gets 403 on writing (POST)
    const employeePostRes = await fetch(`${baseUrl}/price-lists`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${employeeToken}`
      },
      body: JSON.stringify({
        name: 'Employee price list',
        validFrom: new Date().toISOString(),
        items: []
      })
    });
    assert(employeePostRes.status === 403, 'Employee should get 403 on POST /price-lists');
    console.log('✅ Route Authorization & Role restrictions verified');

    // ----------------------------------------------------
    // 5. Validation Schema checks (400 Bad Request)
    // ----------------------------------------------------
    // 5a. Empty name
    const valNameRes = await fetch(`${baseUrl}/price-lists`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: '',
        validFrom: new Date().toISOString(),
        items: [{ productVariantId: variantId, rentalPeriodId: dailyPeriod.id, price: 10 }]
      })
    });
    assert(valNameRes.status === 400, 'Empty name should fail validation with 400');

    // 5b. Negative price
    const valPriceRes = await fetch(`${baseUrl}/price-lists`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'Promo 2026',
        validFrom: new Date().toISOString(),
        items: [{ productVariantId: variantId, rentalPeriodId: dailyPeriod.id, price: -5.50 }]
      })
    });
    assert(valPriceRes.status === 400, 'Negative price should fail validation with 400');

    // 5c. Invalid UUID format
    const valUuidRes = await fetch(`${baseUrl}/price-lists`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'Promo 2026',
        validFrom: new Date().toISOString(),
        items: [{ productVariantId: 'not-a-uuid', rentalPeriodId: dailyPeriod.id, price: 10 }]
      })
    });
    assert(valUuidRes.status === 400, 'Invalid UUID should fail validation with 400');

    // 5d. Empty items array
    const valItemsRes = await fetch(`${baseUrl}/price-lists`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'Promo 2026',
        validFrom: new Date().toISOString(),
        items: []
      })
    });
    assert(valItemsRes.status === 400, 'Empty items should fail validation with 400');

    // 5e. Invalid Date range (validTo < validFrom)
    const valDatesRes = await fetch(`${baseUrl}/price-lists`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'Invalid Dates List',
        validFrom: '2026-08-01T00:00:00.000Z',
        validTo: '2026-07-01T00:00:00.000Z',
        items: [{ productVariantId: variantId, rentalPeriodId: dailyPeriod.id, price: 50.00 }]
      })
    });
    assert(valDatesRes.status === 400, 'validTo < validFrom should fail with 400');

    console.log('✅ Validation schema constraints verified');

    // ----------------------------------------------------
    // 6. Service / Repository Not Found Edge Cases
    // ----------------------------------------------------
    const nonExistentUuid = 'a0000000-0000-0000-0000-000000000000';
    
    // 6a. GET /price-lists/:id (not found)
    const getNotFoundRes = await fetch(`${baseUrl}/price-lists/${nonExistentUuid}`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert(getNotFoundRes.status === 404, 'GET non-existent price list should return 404');

    // 6b. PUT /price-lists/:id (not found)
    const putNotFoundRes = await fetch(`${baseUrl}/price-lists/${nonExistentUuid}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
      body: JSON.stringify({ name: 'Updated' })
    });
    assert(putNotFoundRes.status === 404, 'PUT non-existent price list should return 404');

    // 6c. DELETE /price-lists/:id (not found)
    const deleteNotFoundRes = await fetch(`${baseUrl}/price-lists/${nonExistentUuid}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert(deleteNotFoundRes.status === 404, 'DELETE non-existent price list should return 404');

    // 6d. GET /products/:variantId/price (Variant not found)
    const priceVariantNotFoundRes = await fetch(`${baseUrl}/products/${nonExistentUuid}/price?periodId=${dailyPeriod.id}`);
    assert(priceVariantNotFoundRes.status === 404, 'Price lookup with invalid variant ID should return 404');

    // 6e. GET /products/:variantId/price (Rental period not found)
    const pricePeriodNotFoundRes = await fetch(`${baseUrl}/products/${variantId}/price?periodId=${nonExistentUuid}`);
    assert(pricePeriodNotFoundRes.status === 404, 'Price lookup with invalid period ID should return 404');

    // 6f. GET /products/:variantId/price (Active price not found when no list exists)
    const priceNoListRes = await fetch(`${baseUrl}/products/${variantId}/price?periodId=${dailyPeriod.id}`);
    assert(priceNoListRes.status === 404, 'Price lookup with no active list should return 404');

    console.log('✅ Service / Repository Not Found edge cases verified');

    // ----------------------------------------------------
    // 7. Successful creation of a price list
    // ----------------------------------------------------
    const createRes = await fetch(`${baseUrl}/price-lists`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        name: 'Summer Promo 2026',
        validFrom: '2026-01-01T00:00:00.000Z',
        validTo: '2026-12-31T23:59:59.000Z',
        items: [
          {
            productVariantId: variantId,
            rentalPeriodId: dailyPeriod.id,
            price: 25.50
          },
          {
            productVariantId: variantId,
            rentalPeriodId: weeklyPeriod.id,
            price: 150.00
          }
        ]
      })
    });
    const createJson = await createRes.json();
    assert(createRes.status === 201, 'Admin price list creation should return 201');
    assert(createJson.data.name === 'Summer Promo 2026', 'Name matches');
    assert(createJson.data.items.length === 2, 'Two items created');
    assert(typeof createJson.data.items[0].price === 'number', 'Price must be returned as number');
    priceListId = createJson.data.id;
    console.log('✅ POST /price-lists works');

    // ----------------------------------------------------
    // 8. Test GET /price-lists (Admin & Employee reads)
    // ----------------------------------------------------
    const listRes = await fetch(`${baseUrl}/price-lists`, {
      headers: { 'Authorization': `Bearer ${employeeToken}` }
    });
    const listJson = await listRes.json();
    assert(listRes.status === 200, 'Employee list read returns 200');
    assert(listJson.data.some(pl => pl.id === priceListId), 'Created list present');
    console.log('✅ GET /price-lists works');

    // ----------------------------------------------------
    // 9. Test GET /price-lists/:id
    // ----------------------------------------------------
    const detailRes = await fetch(`${baseUrl}/price-lists/${priceListId}`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const detailJson = await detailRes.json();
    assert(detailRes.status === 200, 'GET detail returns 200');
    assert(detailJson.data.name === 'Summer Promo 2026', 'Name matches');
    console.log('✅ GET /price-lists/:id works');

    // ----------------------------------------------------
    // 10. Test PUT /price-lists/:id (overwriting items)
    // ----------------------------------------------------
    const updateRes = await fetch(`${baseUrl}/price-lists/${priceListId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        name: 'Summer Promo 2026 Updated',
        items: [
          {
            productVariantId: variantId,
            rentalPeriodId: dailyPeriod.id,
            price: 29.99
          }
        ]
      })
    });
    const updateJson = await updateRes.json();
    assert(updateRes.status === 200, 'PUT /price-lists/:id returns 200');
    assert(updateJson.data.name === 'Summer Promo 2026 Updated', 'Name updated');
    assert(updateJson.data.items.length === 1, 'Only one item remains');
    assert(updateJson.data.items[0].price === 29.99, 'Price updated to 29.99');
    console.log('✅ PUT /price-lists/:id works');

    // ----------------------------------------------------
    // 11. Test Price Resolution (active)
    // ----------------------------------------------------
    const resolveRes = await fetch(`${baseUrl}/products/${variantId}/price?periodId=${dailyPeriod.id}`);
    const resolveJson = await resolveRes.json();
    assert(resolveRes.status === 200, 'GET /products/:id/price returns 200');
    assert(resolveJson.data.price === 29.99, 'Resolved price should be 29.99');
    console.log('✅ GET /products/:variantId/price (active) works');

    // ----------------------------------------------------
    // 12. Edge Case: Multiple Matching Price Lists (Choose Newest)
    // ----------------------------------------------------
    // Create another price list that is active, created later, and has a different price
    const createRes2 = await fetch(`${baseUrl}/price-lists`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        name: 'Flash Sale 2026',
        validFrom: '2026-01-01T00:00:00.000Z',
        validTo: '2026-12-31T23:59:59.000Z',
        items: [
          {
            productVariantId: variantId,
            rentalPeriodId: dailyPeriod.id,
            price: 19.99 // Lower price
          }
        ]
      })
    });
    const createJson2 = await createRes2.json();
    assert(createRes2.status === 201, 'Flash Sale price list creation returns 201');
    priceListId2 = createJson2.data.id;

    // Resolve pricing. The newer price list (Flash Sale) should take precedence and return 19.99
    const resolveRes2 = await fetch(`${baseUrl}/products/${variantId}/price?periodId=${dailyPeriod.id}`);
    const resolveJson2 = await resolveRes2.json();
    assert(resolveRes2.status === 200, 'Pricing resolution succeeds');
    assert(resolveJson2.data.price === 19.99, 'Resolved price must be 19.99 (newest price list)');
    console.log('✅ Multiple matching active price lists resolved correctly (newest wins)');

    // ----------------------------------------------------
    // 13. Test expired price list resolution (should fail with 404)
    // ----------------------------------------------------
    // Make both price lists expired
    await prisma.priceList.update({
      where: { id: priceListId },
      data: { validFrom: new Date('2025-01-01'), validTo: new Date('2025-06-01') }
    });
    await prisma.priceList.update({
      where: { id: priceListId2 },
      data: { validFrom: new Date('2025-01-01'), validTo: new Date('2025-06-01') }
    });
    
    const expiredRes = await fetch(`${baseUrl}/products/${variantId}/price?periodId=${dailyPeriod.id}`);
    assert(expiredRes.status === 404, 'Expired price lookup should return 404');
    console.log('✅ GET /products/:variantId/price (expired) returns 404');

    // ----------------------------------------------------
    // 14. Test DELETE /price-lists/:id
    // ----------------------------------------------------
    const deleteRes = await fetch(`${baseUrl}/price-lists/${priceListId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert(deleteRes.status === 200, 'DELETE price-list returns 200');
    
    const deleteRes2 = await fetch(`${baseUrl}/price-lists/${priceListId2}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert(deleteRes2.status === 200, 'DELETE price-list 2 returns 200');
    
    console.log('✅ DELETE /price-lists/:id works');

  } catch (error) {
    console.error('❌ Pricing test failed:', error);
    process.exitCode = 1;
  } finally {
    console.log('🧹 Cleaning up database pricing test records...');
    if (priceListId) {
      await prisma.priceListItem.deleteMany({ where: { priceListId } }).catch(() => {});
      await prisma.priceList.delete({ where: { id: priceListId } }).catch(() => {});
    }
    if (priceListId2) {
      await prisma.priceListItem.deleteMany({ where: { priceListId: priceListId2 } }).catch(() => {});
      await prisma.priceList.delete({ where: { id: priceListId2 } }).catch(() => {});
    }
    if (variantId) {
      await prisma.productVariant.delete({ where: { id: variantId } }).catch(() => {});
    }
    if (productId) {
      await prisma.product.delete({ where: { id: productId } }).catch(() => {});
    }
    if (categoryId) {
      await prisma.category.delete({ where: { id: categoryId } }).catch(() => {});
    }
    if (adminUser) {
      await prisma.user.delete({ where: { id: adminUser.id } }).catch(() => {});
    }
    if (employeeUser) {
      await prisma.user.delete({ where: { id: employeeUser.id } }).catch(() => {});
    }
    if (customerUser) {
      await prisma.user.delete({ where: { id: customerUser.id } }).catch(() => {});
    }
    server.close();
    console.log('Pricing test execution done.');
  }
}

runTests();
