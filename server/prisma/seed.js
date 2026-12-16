import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { ROLE_DEFINITIONS } from '../src/config/roles.js';
import { slugify } from '../src/utils/codes.js';

const prisma = new PrismaClient();

const CATEGORIES = [
  { name: 'Garments', description: 'Ready-to-wear factory garments crafted from combed cotton and blends.', sortOrder: 1 },
  { name: 'Denim', description: 'Heavyweight selvedge and stretch denim trousers and jackets.', sortOrder: 2 },
  { name: 'Formal Wear', description: 'Tailored two-piece suits, tuxedos, and structured trousers.', sortOrder: 3 },
  { name: 'Casual Wear', description: 'Everyday hoodies, crewnecks, knit sets, and essential tees.', sortOrder: 4 },
  { name: 'Leather', description: 'Full-grain leather briefcases, backpacks, belts, and small goods.', sortOrder: 5 },
  { name: 'Accessories', description: 'Finishing accessories and leathercraft essentials.', sortOrder: 6 },
];

const PRODUCTS_SEED = [
  { skuPrefix: 'Z7-DNM-01', name: 'Classic Denim Jeans', category: 'Denim', imageUrl: 'asset:jeans.jpeg', material: '14oz Selvedge Cotton Denim', cost: 22, price: 58, featured: true, description: 'Premium durable denim jeans tailored in our factory denim line with reinforced bar-tack stitching.', sizes: ['30', '32', '34', '36'], colors: ['Indigo', 'Washed Black'] },
  { skuPrefix: 'Z7-GRM-02', name: 'Casual Oxford Shirt', category: 'Garments', imageUrl: 'asset:shirt.jpeg', material: '100% Combed Oxford Cotton', cost: 16, price: 42, featured: false, description: 'Classic everyday button-down oxford shirt with structured collar and single-needle tailoring.', sizes: ['S', 'M', 'L', 'XL'], colors: ['Sky Blue', 'White'] },
  { skuPrefix: 'Z7-CSL-03', name: 'Olive Knit Hoodie', category: 'Casual Wear', imageUrl: 'asset:P14.webp', material: '420gsm Heavyweight French Terry', cost: 19, price: 54, featured: true, description: 'Soft heavyweight olive hoodie engineered for year-round comfort and minimal shrinkage.', sizes: ['S', 'M', 'L', 'XL'], colors: ['Olive', 'Charcoal'] },
  { skuPrefix: 'Z7-GRM-04', name: 'Off-White Overshirt', category: 'Garments', imageUrl: 'asset:P15.webp', material: 'Brushed Cotton Twill', cost: 24, price: 65, featured: true, description: 'Versatile structured overshirt jacket with utility chest pockets and matte horn buttons.', sizes: ['S', 'M', 'L', 'XL'], colors: ['Off-White', 'Sand'] },
  { skuPrefix: 'Z7-GRM-05', name: 'Black Short-Sleeve', category: 'Garments', imageUrl: 'asset:P16.webp', material: 'Mercerized Cotton Poplin', cost: 14, price: 36, featured: false, description: 'Minimalist tailored black short-sleeve shirt with clean concealed placket.', sizes: ['S', 'M', 'L', 'XL'], colors: ['Black'] },
  { skuPrefix: 'Z7-GRM-06', name: 'Striped Long-Sleeve', category: 'Garments', imageUrl: 'asset:P17.webp', material: 'Yarn-Dyed Cotton', cost: 17, price: 46, featured: true, description: 'Crisp blue and white yarn-dyed striped long-sleeve shirt for smart-casual styling.', sizes: ['S', 'M', 'L', 'XL'], colors: ['Blue/White'] },
  { skuPrefix: 'Z7-CSL-07', name: 'Black Crewneck', category: 'Casual Wear', imageUrl: 'asset:P18.webp', material: '380gsm Organic Cotton Fleece', cost: 16, price: 45, featured: false, description: 'Premium heavyweight black crewneck sweatshirt with ribbed collar and cuffs.', sizes: ['S', 'M', 'L', 'XL'], colors: ['Black', 'Heather Grey'] },
  { skuPrefix: 'Z7-CSL-08', name: 'Off-White T-Shirt', category: 'Casual Wear', imageUrl: 'asset:P19.webp', material: '240gsm Combed Jersey', cost: 8, price: 24, featured: true, description: 'Essential heavyweight base-layer t-shirt with double-stitched neckline.', sizes: ['S', 'M', 'L', 'XL'], colors: ['Off-White', 'Black'] },
  { skuPrefix: 'Z7-FRM-09', name: 'Tailored Trousers', category: 'Formal Wear', imageUrl: 'asset:P20.webp', material: 'Super 120s Wool Blend', cost: 28, price: 78, featured: false, description: 'Precision-pressed black tailored trousers with clean tapered leg.', sizes: ['30', '32', '34', '36'], colors: ['Black', 'Charcoal'] },
  { skuPrefix: 'Z7-CSL-10', name: 'Mint Knit Set', category: 'Casual Wear', imageUrl: 'asset:P21.webp', material: 'Cotton-Modal Interlock', cost: 22, price: 62, featured: false, description: 'Coordinated mint knit hoodie and shorts lounge set.', sizes: ['S', 'M', 'L'], colors: ['Mint'] },
  { skuPrefix: 'Z7-CSL-11', name: 'Light Blue Hoodie', category: 'Casual Wear', imageUrl: 'asset:P22.webp', material: '400gsm Loopback Cotton', cost: 18, price: 52, featured: true, description: 'Comfortable everyday light blue pullover hoodie with kangaroo pocket.', sizes: ['S', 'M', 'L', 'XL'], colors: ['Light Blue'] },
  { skuPrefix: 'Z7-GRM-12', name: 'Khaki Quilted Jacket', category: 'Garments', imageUrl: 'asset:P23.webp', material: 'Water-Repellent Nylon & Polyfill', cost: 34, price: 94, featured: false, description: 'Lightweight diamond-quilted jacket delivering warmth without bulk.', sizes: ['M', 'L', 'XL'], colors: ['Khaki', 'Olive'] },
  { skuPrefix: 'Z7-CSL-13', name: 'Striped Knit Hoodie', category: 'Casual Wear', imageUrl: 'asset:P24.webp', material: '12-Gauge Cotton Knit', cost: 21, price: 58, featured: false, description: 'Cream and black horizontal striped knit hoodie.', sizes: ['S', 'M', 'L'], colors: ['Cream/Black'] },
  { skuPrefix: 'Z7-GRM-14', name: 'Floral Kids Dress', category: 'Garments', imageUrl: 'asset:P25.webp', material: '100% Organic Cotton Voile', cost: 11, price: 32, featured: false, description: 'Soft breathable pale green floral dress for children.', sizes: ['4Y', '6Y', '8Y'], colors: ['Pale Green'] },
  { skuPrefix: 'Z7-GRM-15', name: 'Tan Knit Overall', category: 'Garments', imageUrl: 'asset:P26.webp', material: 'Soft Ribbed Cotton Knit', cost: 13, price: 36, featured: false, description: 'Comfortable tan knit overall with adjustable shoulder straps.', sizes: ['4Y', '6Y', '8Y'], colors: ['Tan'] },
  { skuPrefix: 'Z7-CSL-16', name: 'Sheep Motif Sweater', category: 'Casual Wear', imageUrl: 'asset:P27.webp', material: 'Cotton-Wool Jacquard', cost: 15, price: 44, featured: false, description: 'Cream cozy jacquard sweater with woven sheep motif.', sizes: ['S', 'M', 'L'], colors: ['Cream'] },
  { skuPrefix: 'Z7-GRM-17', name: 'Palm Print Kids Set', category: 'Garments', imageUrl: 'asset:P28.webp', material: 'Breathable Cotton Linen', cost: 12, price: 34, featured: false, description: 'Mustard casual two-piece kids set with tropical palm print.', sizes: ['4Y', '6Y', '8Y'], colors: ['Mustard'] },
  { skuPrefix: 'Z7-DNM-18', name: 'Ruffle Denim Jacket', category: 'Denim', imageUrl: 'asset:P29.webp', material: '12oz Ring-Spun Denim', cost: 26, price: 72, featured: true, description: 'Structured mid-wash blue denim jacket with contemporary ruffle detailing.', sizes: ['S', 'M', 'L'], colors: ['Mid Blue'] },
  { skuPrefix: 'Z7-CSL-19', name: 'Pale Pink T-Shirt', category: 'Casual Wear', imageUrl: 'asset:P30.webp', material: '210gsm Organic Jersey', cost: 7, price: 22, featured: false, description: 'Soft garment-dyed pale pink everyday basic tee.', sizes: ['S', 'M', 'L', 'XL'], colors: ['Pale Pink'] },
  { skuPrefix: 'Z7-FRM-20', name: 'Navy Two-Piece Suit', category: 'Formal Wear', imageUrl: 'asset:P31.jpg', material: 'Super 130s Italian Wool', cost: 95, price: 245, featured: true, description: 'Half-canvas navy two-piece suit crafted in our formal tailoring atelier.', sizes: ['48', '50', '52', '54'], colors: ['Navy'] },
  { skuPrefix: 'Z7-FRM-21', name: 'Charcoal Grey Suit', category: 'Formal Wear', imageUrl: 'asset:P32.jpg', material: 'Super 120s Worsted Wool', cost: 92, price: 235, featured: true, description: 'Classic executive charcoal grey two-piece suit with notch lapels.', sizes: ['48', '50', '52', '54'], colors: ['Charcoal Grey'] },
  { skuPrefix: 'Z7-FRM-22', name: 'Light Grey Plaid Suit', category: 'Formal Wear', imageUrl: 'asset:P33.jpg', material: 'Wool-Silk Blend', cost: 98, price: 255, featured: false, description: 'Modern slim-fit light grey plaid suit with breathable Bemberg lining.', sizes: ['48', '50', '52'], colors: ['Light Grey Plaid'] },
  { skuPrefix: 'Z7-FRM-23', name: 'Black Tuxedo', category: 'Formal Wear', imageUrl: 'asset:P34.jpg', material: 'Barathea Wool & Silk Satin', cost: 115, price: 295, featured: false, description: 'Elegant evening tuxedo featuring silk satin peak lapels.', sizes: ['48', '50', '52', '54'], colors: ['Black'] },
  { skuPrefix: 'Z7-FRM-24', name: 'Navy Pinstripe Suit', category: 'Formal Wear', imageUrl: 'asset:P35.jpg', material: 'Super 120s Merino Wool', cost: 96, price: 249, featured: false, description: 'Boardroom-ready navy pinstripe suit with structured shoulders.', sizes: ['48', '50', '52'], colors: ['Navy Pinstripe'] },
  { skuPrefix: 'Z7-LTH-25', name: 'Black Leather Briefcase', category: 'Leather', imageUrl: 'asset:P36.avif', material: 'Full-Grain Vegetable-Tanned Leather', cost: 68, price: 185, featured: true, description: 'Hand-finished business briefcase with padded laptop compartment and brass hardware.', sizes: ['One Size'], colors: ['Black'] },
  { skuPrefix: 'Z7-LTH-26', name: 'Brown Leather Backpack', category: 'Leather', imageUrl: 'asset:P37.webp', material: 'Full-Grain Saddle Leather', cost: 62, price: 168, featured: true, description: 'Durable everyday leather backpack with reinforced stitching.', sizes: ['One Size'], colors: ['Cognac Brown'] },
  { skuPrefix: 'Z7-LTH-27', name: 'Dark Blue Wallet', category: 'Leather', imageUrl: 'asset:P38.webp', material: 'Pebbled Calfskin Leather', cost: 14, price: 42, featured: false, description: 'Slim dark blue leather card holder with hand-burnished edges.', sizes: ['One Size'], colors: ['Dark Blue'] },
  { skuPrefix: 'Z7-LTH-28', name: 'Crocodile Texture Belt', category: 'Leather', imageUrl: 'asset:P39.webp', material: 'Embossed Full-Grain Leather', cost: 16, price: 48, featured: true, description: 'Classic black crocodile-embossed dress belt with brushed nickel buckle.', sizes: ['95cm', '105cm', '115cm'], colors: ['Black'] },
  { skuPrefix: 'Z7-ACC-29', name: 'Leather Crafting Tools', category: 'Accessories', imageUrl: 'asset:P40.webp', material: 'Hardened Steel & Walnut', cost: 28, price: 75, featured: false, description: 'Professional workshop leathercraft kit curated by Z7 master artisans.', sizes: ['Kit'], colors: ['Walnut/Steel'] },
];

const SERVICES_SEED = [
  { title: 'Fabric Production', description: 'High-quality textile manufacturing with advanced weaving and dyeing techniques.', iconKey: 'industry', sortOrder: 1 },
  { title: 'Garment Manufacturing', description: 'End-to-end apparel production tailored to modern market standards.', iconKey: 'tshirt', sortOrder: 2 },
  { title: 'Custom Production', description: 'Bespoke manufacturing services customized to your specific brand needs.', iconKey: 'cut', sortOrder: 3 },
  { title: 'Sourcing', description: 'Global material sourcing ensuring the best quality raw materials.', iconKey: 'globe', sortOrder: 4 },
  { title: 'Finishing', description: 'Premium detailing and finishing for a luxurious final product.', iconKey: 'box', sortOrder: 5 },
  { title: 'Quality Control', description: 'Rigorous inspection processes to ensure zero-defect consistency.', iconKey: 'check', sortOrder: 6 },
];

const BLOG_SEED = [
  {
    title: 'The Evolution of Textile Manufacturing',
    category: 'Textile Manufacturing',
    excerpt: 'Discover how modern machinery and sustainable practices are reshaping the global textile industry.',
    content: 'The global textile industry has undergone a remarkable transformation over the past decade. Modern weaving machines operate with micron-level accuracy while closed-loop water systems and IoT floor sensors reduce waste and elevate quality consistency across every production run.',
    imageUrl: 'asset:P1.jpg',
  },
  {
    title: 'Understanding Premium Denim Quality',
    category: 'Denim',
    excerpt: 'A deep dive into the weaving, dyeing, and finishing processes that define high-quality denim.',
    content: 'From long-staple cotton selection and ring spinning to shuttle-loom selvedge weaving and rope indigo dyeing, authentic denim engineering creates garments that age gracefully and maintain structural integrity for years.',
    imageUrl: 'asset:P2.jpg',
  },
  {
    title: 'Leather Craftsmanship in Modern Fashion',
    category: 'Leather Craftsmanship',
    excerpt: 'Exploring the delicate balance between traditional techniques and contemporary leather design.',
    content: 'Vegetable tanning, precision hide cutting, saddle stitching, and multi-layer hand-burnished edges define our leather goods atelier at Z7 Clothes Factory.',
    imageUrl: 'asset:P3.webp',
  },
  {
    title: 'Formal Wear: The Art of the Perfect Fit',
    category: 'Formal Wear',
    excerpt: 'Inside the precision tailoring and pattern making that elevates formal garments from ordinary to exceptional.',
    content: 'Pattern engineering, floating canvas construction, pad-stitched lapels, and multi-stage steam pressing transform fine Italian wool into garments with unmistakable silhouette and poise.',
    imageUrl: 'asset:P4.jpg',
  },
  {
    title: 'Sustainable Sourcing in Global Supply Chains',
    category: 'Sustainability',
    excerpt: 'How responsible raw material sourcing is becoming the competitive advantage in modern textile manufacturing.',
    content: 'Traceable fibers, ZDHC chemical compliance, waterless digital printing, and recycled blends are embedded into every tier of Z7 Clothes Factory sourcing.',
    imageUrl: 'asset:P5.jpg',
  },
  {
    title: 'Quality Control: The Science Behind Zero Defects',
    category: 'Quality Control',
    excerpt: 'The systems, methodologies, and mindset that enable world-class manufacturing quality.',
    content: 'Statistical Process Control (SPC), inline sewing inspections, and international AQL sampling protocols guarantee that only approved batches leave our warehouse.',
    imageUrl: 'asset:P6.jpg',
  },
];

async function main() {
  console.log('[Z7 Seed] Initializing roles...');
  const roleMap = {};
  for (const [code, def] of Object.entries(ROLE_DEFINITIONS)) {
    const role = await prisma.role.upsert({
      where: { code },
      update: { name: def.name, description: def.description, permissions: def.permissions },
      create: { code, name: def.name, description: def.description, permissions: def.permissions },
    });
    roleMap[code] = role;
  }

  // Create initial Super Admin only if not already present (never overwrites production passwords)
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@z7factory.com').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Z7Admin@2026!';
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash,
        fullName: 'Z7 Factory Director',
        phone: '+20 100 000 0000',
        roleId: roleMap.SUPER_ADMIN.id,
      },
    });
    console.log(`[Z7 Seed] Created initial Super Admin: ${adminEmail}`);
  }

  // Warehouses
  console.log('[Z7 Seed] Initializing warehouses...');
  const mainWh = await prisma.warehouse.upsert({
    where: { code: 'WH-MAIN' },
    update: {},
    create: {
      code: 'WH-MAIN',
      name: 'Main Finished Goods Warehouse',
      location: 'Zone A — Industrial City, Building 7',
      description: 'Primary direct-to-customer finished apparel warehouse.',
    },
  });
  await prisma.warehouse.upsert({
    where: { code: 'WH-RAW' },
    update: {},
    create: {
      code: 'WH-RAW',
      name: 'Raw Textiles & Leather Depot',
      location: 'Zone B — Industrial City, Building 3',
      description: 'Fabrics, leather hides, buttons, zippers, and trims.',
    },
  });

  // Categories
  console.log('[Z7 Seed] Initializing categories...');
  const categoryMap = {};
  for (const c of CATEGORIES) {
    const cat = await prisma.category.upsert({
      where: { name: c.name },
      update: { description: c.description, sortOrder: c.sortOrder },
      create: { name: c.name, slug: slugify(c.name), description: c.description, sortOrder: c.sortOrder },
    });
    categoryMap[c.name] = cat;
  }

  // Products, Variants & Inventory (only seed if product does not exist)
  console.log('[Z7 Seed] Initializing products, variants, and inventory...');
  let productIdx = 0;
  for (const p of PRODUCTS_SEED) {
    productIdx++;
    const existing = await prisma.product.findUnique({ where: { skuPrefix: p.skuPrefix } });
    if (existing) continue;

    const product = await prisma.product.create({
      data: {
        skuPrefix: p.skuPrefix,
        name: p.name,
        slug: slugify(p.name),
        description: p.description,
        categoryId: categoryMap[p.category].id,
        material: p.material,
        baseCostPrice: p.cost,
        baseSellingPrice: p.price,
        status: 'ACTIVE',
        featured: p.featured,
        imageUrl: p.imageUrl,
        specifications: {
          material: p.material,
          origin: 'Z7 Clothes Factory Atelier',
          qualityGrade: 'AQL 1.5 Export Grade',
          care: 'Follow garment care label',
        },
        images: {
          create: { url: p.imageUrl, altText: p.name, isPrimary: true, sortOrder: 0 },
        },
      },
    });

    let variantIdx = 0;
    for (const size of p.sizes) {
      for (const color of p.colors) {
        variantIdx++;
        const colorCode = color.replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase() || 'STD';
        const sku = `${p.skuPrefix}-${size.toUpperCase()}-${colorCode}`;

        // Realistic stock distribution including a few low-stock and overstock cases
        let initialStock = 35 + ((productIdx * 7 + variantIdx * 11) % 70);
        if (productIdx === 5 && variantIdx === 1) initialStock = 4; // Low stock
        if (productIdx === 10 && variantIdx === 1) initialStock = 0; // Out of stock
        if (productIdx === 8 && variantIdx === 1) initialStock = 260; // Overstock

        const variant = await prisma.productVariant.create({
          data: {
            productId: product.id,
            sku,
            size,
            color,
            material: p.material,
            costPrice: p.cost,
            sellingPrice: p.price,
          },
        });

        const inv = await prisma.inventory.create({
          data: {
            variantId: variant.id,
            warehouseId: mainWh.id,
            locationCode: `A-${String(productIdx).padStart(2, '0')}-${variantIdx}`,
            currentStock: initialStock,
            reservedStock: 0,
            minStockLevel: 10,
            maxStockLevel: 200,
          },
        });

        if (initialStock > 0) {
          await prisma.inventoryTransaction.create({
            data: {
              inventoryId: inv.id,
              variantId: variant.id,
              type: 'STOCK_IN',
              quantityDelta: initialStock,
              previousStock: 0,
              newStock: initialStock,
              previousReserved: 0,
              newReserved: 0,
              referenceType: 'INITIAL_SEED',
              referenceId: sku,
              reason: 'Initial warehouse inventory count',
            },
          });
        }
      }
    }
  }

  // Services
  const serviceCount = await prisma.serviceItem.count();
  if (serviceCount === 0) {
    await prisma.serviceItem.createMany({ data: SERVICES_SEED });
  }

  // Blog Posts
  const blogCount = await prisma.blogPost.count();
  if (blogCount === 0) {
    for (const post of BLOG_SEED) {
      await prisma.blogPost.create({
        data: {
          ...post,
          slug: slugify(post.title),
          published: true,
        },
      });
    }
  }

  // Website Settings
  const defaultSettings = [
    { key: 'brand_name', value: 'Z7 Clothes Factory', group: 'branding' },
    { key: 'tagline', value: 'Factory Inventory Management & Direct-to-Customer Sales Platform', group: 'branding' },
    { key: 'contact_email', value: 'sales@z7factory.com', group: 'contact' },
    { key: 'contact_phone', value: '+20 100 000 0000', group: 'contact' },
    { key: 'factory_address', value: 'Industrial City, Textile Zone A, Building 7', group: 'contact' },
    { key: 'currency', value: 'USD', group: 'commerce' },
    { key: 'free_shipping_threshold', value: '250', group: 'commerce' },
    { key: 'standard_shipping_fee', value: '15', group: 'commerce' },
  ];
  for (const s of defaultSettings) {
    await prisma.websiteSetting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }

  console.log('[Z7 Seed] Completed successfully.');
}

main()
  .catch((e) => {
    console.error('[Z7 Seed] Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
