import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting full database seed for Enterprise Rental System...');

  // Clean existing seed tables to allow re-seeding
  await prisma.employeeFeaturePermission.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.priceListItem.deleteMany();
  await prisma.priceList.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.address.deleteMany();

  console.log('🧹 Cleaned existing catalog data');

  // 1. Hash Passwords
  const adminPassword = await bcrypt.hash('Admin@123', 12);
  const employeePassword = await bcrypt.hash('Employee@123', 12);
  const customerPassword = await bcrypt.hash('Customer@123', 12);

  // 2. Seed System Users
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@rentalhub.com' },
    update: {},
    create: {
      fullName: 'System Administrator',
      email: 'admin@rentalhub.com',
      passwordHash: adminPassword,
      role: 'ADMIN',
      isActive: true
    }
  });

  const employeeUser = await prisma.user.upsert({
    where: { email: 'employee@rentalhub.com' },
    update: {},
    create: {
      fullName: 'John Operations Manager',
      email: 'employee@rentalhub.com',
      passwordHash: employeePassword,
      role: 'EMPLOYEE',
      isActive: true
    }
  });

  const customerUser = await prisma.user.upsert({
    where: { email: 'customer@rentalhub.com' },
    update: {},
    create: {
      fullName: 'Jane Customer',
      email: 'customer@rentalhub.com',
      passwordHash: customerPassword,
      role: 'CUSTOMER',
      phone: '+1 (555) 987-6543',
      isActive: true
    }
  });

  console.log('✅ Users seeded');

  // Seed System Features for permission checks
  const featCatalog = await prisma.feature.upsert({
    where: { code: 'CATALOG_MANAGE' },
    update: {},
    create: { code: 'CATALOG_MANAGE', name: 'Manage Catalog Products & Categories' }
  });

  const featInventory = await prisma.feature.upsert({
    where: { code: 'INVENTORY_MANAGE' },
    update: {},
    create: { code: 'INVENTORY_MANAGE', name: 'Manage Physical Asset Inventory Barcodes' }
  });

  const featPricing = await prisma.feature.upsert({
    where: { code: 'PRICING_MANAGE' },
    update: {},
    create: { code: 'PRICING_MANAGE', name: 'Manage Master Price Lists' }
  });

  console.log('✅ System Features seeded');

  // Grant Employee permissions
  await prisma.employeeFeaturePermission.createMany({
    data: [
      { employeeId: employeeUser.id, featureId: featCatalog.id, isAllowed: true },
      { employeeId: employeeUser.id, featureId: featInventory.id, isAllowed: true },
      { employeeId: employeeUser.id, featureId: featPricing.id, isAllowed: true }
    ]
  });

  console.log('✅ Employee Feature Permissions seeded');

  // 3. Customer Address
  await prisma.address.create({
    data: {
      userId: customerUser.id,
      addressType: 'BOTH',
      line1: '100 Innovation Way',
      line2: 'Suite 400',
      city: 'San Francisco',
      state: 'CA',
      country: 'USA',
      postalCode: '94105',
      isDefault: true,
      createdBy: customerUser.id
    }
  });

  // 4. Categories
  const catFurniture = await prisma.category.create({
    data: { name: 'Furniture', slug: 'furniture', description: 'Sofas, ergonomic chairs, and staging setups', createdBy: adminUser.id }
  });

  const catElectronics = await prisma.category.create({
    data: { name: 'Electronics', slug: 'electronics', description: 'Smart TVs, cameras, and audio sound systems', createdBy: adminUser.id }
  });

  const catTools = await prisma.category.create({
    data: { name: 'Power Tools', slug: 'power-tools', description: 'Drills, saws, and heavy equipment', createdBy: adminUser.id }
  });

  const catGaming = await prisma.category.create({
    data: { name: 'Gaming & Entertainment', slug: 'gaming', description: 'Next-gen gaming consoles & controllers', createdBy: adminUser.id }
  });

  // 5. Master Rental Periods
  const hourlyPeriod = await prisma.rentalPeriod.upsert({
    where: { code: 'HOURLY' },
    update: {},
    create: { code: 'HOURLY', name: 'Hourly Duration', durationHours: 1 }
  });

  const dailyPeriod = await prisma.rentalPeriod.upsert({
    where: { code: 'DAILY' },
    update: {},
    create: { code: 'DAILY', name: 'Daily Duration (24 Hours)', durationHours: 24 }
  });

  const weeklyPeriod = await prisma.rentalPeriod.upsert({
    where: { code: 'WEEKLY' },
    update: {},
    create: { code: 'WEEKLY', name: 'Weekly Duration (7 Days)', durationHours: 168 }
  });

  const monthlyPeriod = await prisma.rentalPeriod.upsert({
    where: { code: 'MONTHLY' },
    update: {},
    create: { code: 'MONTHLY', name: 'Monthly Duration (30 Days)', durationHours: 720 }
  });

  // 6. Products with Clean Upload Paths
  const prodSofa = await prisma.product.create({
    data: {
      categoryId: catFurniture.id,
      name: 'Emerald Luxury 3-Seater Velvet Sofa',
      slug: 'emerald-luxury-3-seater-sofa',
      description: 'Modern luxury velvet sofa in deep emerald green with plush cushions.',
      createdBy: adminUser.id,
      variants: {
        create: [
          {
            sku: 'SKU-SOFA-EMERALD-3S',
            brand: 'IKEA',
            color: 'Emerald Green',
            size: '3-Seater',
            images: { create: [{ imageUrl: '/uploads/sofa.png', isPrimary: true }] }
          }
        ]
      }
    },
    include: { variants: true }
  });

  const prodChair = await prisma.product.create({
    data: {
      categoryId: catFurniture.id,
      name: 'Executive Ergonomic Mesh Office Chair',
      slug: 'executive-ergonomic-mesh-chair',
      description: 'High-back mesh office chair with adjustable lumbar support and 3D armrests.',
      createdBy: adminUser.id,
      variants: {
        create: [
          {
            sku: 'SKU-CHAIR-EXEC-MESH',
            brand: 'Herman Miller',
            color: 'Black',
            size: 'Executive',
            images: { create: [{ imageUrl: '/uploads/chair.png', isPrimary: true }] }
          }
        ]
      }
    },
    include: { variants: true }
  });

  const prodCamera = await prisma.product.create({
    data: {
      categoryId: catElectronics.id,
      name: 'Professional 4K DSLR Camera Kit',
      slug: 'professional-4k-dslr-camera-kit',
      description: 'Ultra 4K cinema video recording with 24-70mm f/2.8 lens kit.',
      createdBy: adminUser.id,
      variants: {
        create: [
          {
            sku: 'SKU-CAM-CANON-4K',
            brand: 'Canon',
            color: 'Black',
            size: 'Standard Lens Kit',
            images: { create: [{ imageUrl: '/uploads/camera.png', isPrimary: true }] }
          }
        ]
      }
    },
    include: { variants: true }
  });

  const prodSpeaker = await prisma.product.create({
    data: {
      categoryId: catElectronics.id,
      name: 'High-Power Event DJ Loudspeaker Towers',
      slug: 'high-power-event-dj-speaker-towers',
      description: 'Dual 2000W Bluetooth PA speaker towers with integrated mixer for events and parties.',
      createdBy: adminUser.id,
      variants: {
        create: [
          {
            sku: 'SKU-SPK-JBL-2000W',
            brand: 'JBL',
            color: 'Black',
            size: 'Dual Tower',
            images: { create: [{ imageUrl: '/uploads/speaker.png', isPrimary: true }] }
          }
        ]
      }
    },
    include: { variants: true }
  });

  const prodTV = await prisma.product.create({
    data: {
      categoryId: catElectronics.id,
      name: 'Samsung 55-Inch 4K Smart LED TV',
      slug: 'samsung-55-inch-4k-smart-tv',
      description: 'Crystal UHD Smart TV with HDR10+ and built-in streaming apps.',
      createdBy: adminUser.id,
      variants: {
        create: [
          {
            sku: 'SKU-TV-SAM-55',
            brand: 'Samsung',
            color: 'Black',
            size: '55 Inch',
            images: { create: [{ imageUrl: 'https://images.unsplash.com/photo-1593784991095-87710daf0733?w=800&auto=format&fit=crop', isPrimary: true }] }
          }
        ]
      }
    },
    include: { variants: true }
  });

  const prodPS5 = await prisma.product.create({
    data: {
      categoryId: catGaming.id,
      name: 'PlayStation 5 Console + 2 DualSense Controllers',
      slug: 'playstation-5-console-bundle',
      description: 'High-speed SSD 4K gaming console with 2 wireless controllers.',
      createdBy: adminUser.id,
      variants: {
        create: [
          {
            sku: 'SKU-PS5-DUAL-BUNDLE',
            brand: 'Sony',
            color: 'White',
            size: 'Standard Edition',
            images: { create: [{ imageUrl: 'https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=800&auto=format&fit=crop', isPrimary: true }] }
          }
        ]
      }
    },
    include: { variants: true }
  });

  console.log('✅ Products & clean image URLs seeded');

  // 7. Price List Items
  await prisma.priceList.create({
    data: {
      name: 'Enterprise Master Price List 2026',
      validFrom: new Date('2026-01-01'),
      validTo: new Date('2026-12-31'),
      createdBy: adminUser.id,
      items: {
        create: [
          { productVariantId: prodSofa.variants[0].id, rentalPeriodId: monthlyPeriod.id, price: 1499.00 },
          { productVariantId: prodChair.variants[0].id, rentalPeriodId: dailyPeriod.id, price: 199.00 },
          { productVariantId: prodCamera.variants[0].id, rentalPeriodId: dailyPeriod.id, price: 899.00 },
          { productVariantId: prodSpeaker.variants[0].id, rentalPeriodId: dailyPeriod.id, price: 1200.00 },
          { productVariantId: prodTV.variants[0].id, rentalPeriodId: dailyPeriod.id, price: 499.00 },
          { productVariantId: prodPS5.variants[0].id, rentalPeriodId: hourlyPeriod.id, price: 120.00 }
        ]
      }
    }
  });

  // 8. Physical Barcode Assets
  await prisma.inventoryItem.createMany({
    data: [
      { productVariantId: prodSofa.variants[0].id, assetCode: 'BC-SOFA-001', status: 'AVAILABLE', condition: 'NEW', createdBy: adminUser.id },
      { productVariantId: prodChair.variants[0].id, assetCode: 'BC-CHAIR-001', status: 'AVAILABLE', condition: 'NEW', createdBy: adminUser.id },
      { productVariantId: prodCamera.variants[0].id, assetCode: 'BC-CAM-001', status: 'AVAILABLE', condition: 'GOOD', createdBy: adminUser.id },
      { productVariantId: prodSpeaker.variants[0].id, assetCode: 'BC-SPK-001', status: 'AVAILABLE', condition: 'GOOD', createdBy: adminUser.id },
      { productVariantId: prodTV.variants[0].id, assetCode: 'BC-TV-001', status: 'RENTED', condition: 'GOOD', createdBy: adminUser.id },
      { productVariantId: prodPS5.variants[0].id, assetCode: 'BC-PS5-001', status: 'AVAILABLE', condition: 'NEW', createdBy: adminUser.id }
    ]
  });

  console.log('✅ Physical Inventory Barcode Assets seeded');

  console.log('\n🎉 SEEDING COMPLETED WITH CLEAN IMAGE ALIASES!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
