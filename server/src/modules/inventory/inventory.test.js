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
  console.log(`Test server listening on port ${port}`);

  const baseUrl = `http://localhost:${port}`;
  let adminUser;
  let adminToken;
  
  let unauthEmployee;
  let unauthToken;

  let permittedEmployee;
  let permittedToken;
  
  let categoryId;
  let productId;
  let variantId;
  let inventoryItemId;
  let permissionId;

  try {
    // 1. Setup users
    adminUser = await prisma.user.create({
      data: {
        fullName: 'Inventory Test Admin',
        email: `inv_admin_${Date.now()}@example.com`,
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

    unauthEmployee = await prisma.user.create({
      data: {
        fullName: 'Inventory Test Employee Unauth',
        email: `inv_emp_unauth_${Date.now()}@example.com`,
        passwordHash: 'dummyhash',
        role: 'EMPLOYEE',
        isActive: true
      }
    });
    unauthToken = generateAccessToken({
      id: unauthEmployee.id,
      role: unauthEmployee.role,
      email: unauthEmployee.email
    });

    permittedEmployee = await prisma.user.create({
      data: {
        fullName: 'Inventory Test Employee Permitted',
        email: `inv_emp_perm_${Date.now()}@example.com`,
        passwordHash: 'dummyhash',
        role: 'EMPLOYEE',
        isActive: true
      }
    });
    permittedToken = generateAccessToken({
      id: permittedEmployee.id,
      role: permittedEmployee.role,
      email: permittedEmployee.email
    });

    // Setup permission
    const invFeature = await prisma.feature.findUnique({
      where: { code: 'INVENTORY_MANAGE' }
    });
    assert(invFeature !== null, 'INVENTORY_MANAGE feature should exist in seeded features');

    const perm = await prisma.employeeFeaturePermission.create({
      data: {
        employeeId: permittedEmployee.id,
        featureId: invFeature.id,
        isAllowed: true
      }
    });
    permissionId = perm.id;

    console.log('✅ Users and permission set up');

    // 2. Setup Catalog Data
    const cat = await prisma.category.create({
      data: {
        name: 'Inventory Test Tools',
        slug: `inv-test-tools-${Date.now()}`
      }
    });
    categoryId = cat.id;

    const prod = await prisma.product.create({
      data: {
        name: 'Inventory Test Drill',
        slug: `inv-test-drill-${Date.now()}`,
        categoryId
      }
    });
    productId = prod.id;

    const variant = await prisma.productVariant.create({
      data: {
        sku: 'TESTDRILLSKU',
        productId
      }
    });
    variantId = variant.id;

    console.log('✅ Catalog records set up');

    // 3. Test unauthorized endpoint access (Employee without permission gets 403)
    const unauthRes = await fetch(`${baseUrl}/inventory`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${unauthToken}`
      },
      body: JSON.stringify({
        productVariantId: variantId,
        condition: 'NEW',
        location: 'Aisle 1'
      })
    });
    assert(unauthRes.status === 403, 'Unauthorized employee should be blocked with 403');
    console.log('✅ Endpoint authorization checks work');

    // 4. Test POST /inventory (permitted employee creates successfully)
    const createRes = await fetch(`${baseUrl}/inventory`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${permittedToken}`
      },
      body: JSON.stringify({
        productVariantId: variantId,
        condition: 'NEW',
        location: 'Aisle 2, Shelf 3'
      })
    });
    const createJson = await createRes.json();
    assert(createRes.status === 201, 'POST /inventory should return 201');
    assert(createJson.success === true, 'Success should be true');
    assert(createJson.data.assetCode.startsWith('AST-TESTDRIL-'), 'Barcode should match the AST-<SKUPREFIX>- pattern');
    assert(createJson.data.status === 'AVAILABLE', 'Initial status should be AVAILABLE');
    assert(createJson.data.condition === 'NEW', 'Condition should be NEW');
    assert(createJson.data.version === 0, 'Version should start at 0');
    inventoryItemId = createJson.data.id;
    console.log('✅ POST /inventory works & barcode auto-generated');

    // 5. Test GET /inventory listing and filters
    const listRes = await fetch(`${baseUrl}/inventory?status=AVAILABLE&variantId=${variantId}`, {
      headers: { 'Authorization': `Bearer ${permittedToken}` }
    });
    const listJson = await listRes.json();
    assert(listRes.status === 200, 'GET /inventory returns 200');
    assert(listJson.data.length === 1, 'Returns 1 item');
    assert(listJson.data[0].id === inventoryItemId, 'Item ID matches');
    console.log('✅ GET /inventory listing and filtering works');

    // 6. Test GET /inventory/:id detail
    const detailRes = await fetch(`${baseUrl}/inventory/${inventoryItemId}`, {
      headers: { 'Authorization': `Bearer ${permittedToken}` }
    });
    const detailJson = await detailRes.json();
    assert(detailRes.status === 200, 'GET /inventory/:id returns 200');
    assert(detailJson.data.assetCode === createJson.data.assetCode, 'Asset code matches');
    console.log('✅ GET /inventory/:id works');

    // 7. Test PUT /inventory/:id Optimistic Locking (version mismatch throws 409)
    const lockRes = await fetch(`${baseUrl}/inventory/${inventoryItemId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${permittedToken}`
      },
      body: JSON.stringify({
        version: 999, // mismatched version
        location: 'New Location'
      })
    });
    const lockJson = await lockRes.json();
    assert(lockRes.status === 409, 'Optimistic locking conflict should return 409');
    assert(lockJson.message.includes('Optimistic locking conflict'), 'Error message match');
    console.log('✅ Optimistic locking mismatch rejected with 409');

    // 8. Test PUT /inventory/:id Successful update (version matches, version bumps in DB)
    const updateRes = await fetch(`${baseUrl}/inventory/${inventoryItemId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${permittedToken}`
      },
      body: JSON.stringify({
        version: 0, // correct version
        location: 'Aisle 3'
      })
    });
    const updateJson = await updateRes.json();
    assert(updateRes.status === 200, 'PUT /inventory/:id should return 200');
    assert(updateJson.data.location === 'Aisle 3', 'Location updated');
    assert(updateJson.data.version === 1, 'Version bumped to 1 in DB via trigger');
    console.log('✅ PUT /inventory/:id works and version auto-bumps');

    // 9. Test DB status transition state machine trigger constraint
    // Allowed: AVAILABLE -> RETIRED
    const retiredRes = await fetch(`${baseUrl}/inventory/${inventoryItemId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${permittedToken}`
      },
      body: JSON.stringify({
        version: 1, // updated version
        status: 'RETIRED'
      })
    });
    const retiredJson = await retiredRes.json();
    assert(retiredRes.status === 200, 'Allowed transition to RETIRED returns 200');
    assert(retiredJson.data.status === 'RETIRED', 'Status updated to RETIRED');
    assert(retiredJson.data.version === 2, 'Version bumped to 2');

    // Disallowed: RETIRED -> AVAILABLE (Triggers fn_validate_inventory_status_transition exception)
    const invalidTransitionRes = await fetch(`${baseUrl}/inventory/${inventoryItemId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${permittedToken}`
      },
      body: JSON.stringify({
        version: 2,
        status: 'AVAILABLE'
      })
    });
    const invalidTransitionJson = await invalidTransitionRes.json();
    assert(invalidTransitionRes.status === 400, 'Illegal transition from RETIRED should return 400');
    assert(invalidTransitionJson.message.includes('Inventory item is RETIRED and cannot change status'), 'Error maps from DB trigger');
    console.log('✅ DB trigger validation state-machine transitions enforced and mapped to 400');

    // 10. Test DELETE /inventory/:id soft-delete
    const deleteRes = await fetch(`${baseUrl}/inventory/${inventoryItemId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${permittedToken}` }
    });
    assert(deleteRes.status === 200, 'DELETE /inventory/:id returns 200');
    console.log('✅ DELETE /inventory/:id works');

    // Verify soft deleted item is not listed or fetched
    const checkRes = await fetch(`${baseUrl}/inventory/${inventoryItemId}`, {
      headers: { 'Authorization': `Bearer ${permittedToken}` }
    });
    assert(checkRes.status === 404, 'Soft deleted item should not be retrievable (404)');
    console.log('✅ Soft-deleted item successfully hidden');

  } catch (error) {
    console.error('❌ Inventory test failed:', error);
    process.exitCode = 1;
  } finally {
    console.log('🧹 Cleaning up database inventory test records...');
    if (inventoryItemId) {
      // Hard delete from DB to keep test db clean
      await prisma.inventoryItem.delete({ where: { id: inventoryItemId } }).catch(() => {});
    }
    if (permissionId) {
      await prisma.employeeFeaturePermission.delete({ where: { id: permissionId } }).catch(() => {});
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
    if (unauthEmployee) {
      await prisma.user.delete({ where: { id: unauthEmployee.id } }).catch(() => {});
    }
    if (permittedEmployee) {
      await prisma.user.delete({ where: { id: permittedEmployee.id } }).catch(() => {});
    }
    server.close();
    console.log('Inventory test execution done.');
  }
}

runTests();
