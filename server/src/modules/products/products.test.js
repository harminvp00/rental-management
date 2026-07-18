import app from '../../app/app.js';
import { prisma } from '../../config/database.js';
import { generateAccessToken } from '../auth/auth.utils.js';
import fs from 'fs';
import path from 'path';

function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function runTests() {
  const port = 5001;
  const server = app.listen(port);
  console.log(`Test server listening on port ${port}`);

  const baseUrl = `http://localhost:${port}`;
  let adminUser;
  let adminToken;
  let categoryId;
  let productId;
  let variantId;
  let uploadedImageUrl;

  try {
    const uniqueEmail = `test_admin_${Date.now()}@example.com`;
    adminUser = await prisma.user.create({
      data: {
        fullName: 'Test Admin',
        email: uniqueEmail,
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
    console.log('✅ Created test admin user & token');

    const catRes = await fetch(`${baseUrl}/categories`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        name: 'Test Tools',
        description: 'A category for test tools'
      })
    });
    const catJson = await catRes.json();
    assert(catRes.status === 201, 'Category creation status should be 201');
    assert(catJson.success === true, 'Category creation success should be true');
    assert(catJson.data.name === 'Test Tools', 'Category name match');
    categoryId = catJson.data.id;
    console.log('✅ POST /categories works');

    const listCatRes = await fetch(`${baseUrl}/categories`);
    const listCatJson = await listCatRes.json();
    assert(listCatRes.status === 200, 'Categories list status 200');
    assert(listCatJson.data.some(c => c.id === categoryId), 'Created category in list');
    console.log('✅ GET /categories works');

    const prodRes = await fetch(`${baseUrl}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        categoryId,
        name: 'Test Hammer Drill',
        description: 'Heavy duty test hammer drill',
        variants: [
          {
            sku: `SKU-TEST-HAMMER-${Date.now()}`,
            brand: 'TestBrand',
            color: 'Red',
            size: 'Medium'
          }
        ]
      })
    });
    const prodJson = await prodRes.json();
    assert(prodRes.status === 201, 'Product creation status 201');
    assert(prodJson.data.name === 'Test Hammer Drill', 'Product name matches');
    assert(prodJson.data.categoryName === 'Test Tools', 'Category name populated');
    assert(prodJson.data.variants.length === 1, 'One variant created');
    productId = prodJson.data.id;
    variantId = prodJson.data.variants[0].id;
    console.log('✅ POST /products works');

    const searchRes = await fetch(`${baseUrl}/products?search=hammer`);
    const searchJson = await searchRes.json();
    assert(searchRes.status === 200, 'Search product status 200');
    assert(searchJson.data.some(p => p.id === productId), 'Search finds created product');
    console.log('✅ GET /products (search/list) works');

    const singleProdRes = await fetch(`${baseUrl}/products/${prodJson.data.slug}`);
    const singleProdJson = await singleProdRes.json();
    assert(singleProdRes.status === 200, 'Single product fetch status 200');
    assert(singleProdJson.data.id === productId, 'Matches product ID');
    console.log('✅ GET /products/:idOrSlug works');

    const boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
    const filename = 'test-image.png';
    const fileContent = 'dummy image content';
    const bodyBuffer = Buffer.concat([
      Buffer.from(`--${boundary}\r\n`),
      Buffer.from(`Content-Disposition: form-data; name="image"; filename="${filename}"\r\n`),
      Buffer.from('Content-Type: image/png\r\n\r\n'),
      Buffer.from(fileContent),
      Buffer.from('\r\n'),
      Buffer.from(`--${boundary}\r\n`),
      Buffer.from('Content-Disposition: form-data; name="isPrimary"\r\n\r\n'),
      Buffer.from('true'),
      Buffer.from('\r\n'),
      Buffer.from(`--${boundary}--\r\n`)
    ]);

    const uploadRes = await fetch(`${baseUrl}/variants/${variantId}/images`, {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Authorization': `Bearer ${adminToken}`
      },
      body: bodyBuffer
    });
    const uploadJson = await uploadRes.json();
    assert(uploadRes.status === 201, 'Image upload status 201');
    assert(uploadJson.data.imageUrl.startsWith('/uploads/'), 'Image URL starts with /uploads/');
    uploadedImageUrl = uploadJson.data.imageUrl;
    console.log('✅ POST /variants/:id/images works');

    const productAfterImageRes = await fetch(`${baseUrl}/products/${productId}`);
    const productAfterImageJson = await productAfterImageRes.json();
    assert(productAfterImageJson.data.primaryImageUrl === uploadedImageUrl, 'primaryImageUrl is populated correctly');
    console.log('✅ product.primaryImageUrl resolved from variants works');

    const deleteRes = await fetch(`${baseUrl}/products/${productId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${adminToken}`
      }
    });
    assert(deleteRes.status === 200, 'Product deletion status 200');

    const listAfterDeleteRes = await fetch(`${baseUrl}/products`);
    const listAfterDeleteJson = await listAfterDeleteRes.json();
    assert(!listAfterDeleteJson.data.some(p => p.id === productId), 'Deleted product is not in list');
    console.log('✅ DELETE /products/:id works');

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exitCode = 1;
  } finally {
    console.log('🧹 Cleaning up database test records...');
    
    if (uploadedImageUrl) {
      const localFilePath = path.join(path.resolve(), 'src/modules', uploadedImageUrl);
      if (fs.existsSync(localFilePath)) {
        fs.unlinkSync(localFilePath);
      }
    }

    if (productId) {
      await prisma.productImage.deleteMany({
        where: { productVariant: { productId } }
      });
      await prisma.productVariant.deleteMany({
        where: { productId }
      });
      await prisma.product.delete({
        where: { id: productId }
      });
    }
    if (categoryId) {
      await prisma.category.delete({
        where: { id: categoryId }
      });
    }
    if (adminUser) {
      await prisma.user.delete({
        where: { id: adminUser.id }
      });
    }
    server.close();
    console.log('Done.');
  }
}

runTests();
