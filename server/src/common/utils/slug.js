

export const generateSlug = (text) => {
  if (!text) return '';
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')           // Replace spaces with -
    .replace(/[^\w\-]+/g, '')       // Remove all non-word chars
    .replace(/\-\-+/g, '-');        // Replace multiple - with single -
};

/**
 * Generates a unique slug for a given model in Prisma
 * @param {string} baseName - The name to slugify
 * @param {string} modelName - The Prisma model name (e.g., 'category', 'product')
 * @param {object} prismaClient - The Prisma client instance
 * @returns {Promise<string>} A unique slug
 */
export const makeUniqueSlug = async (baseName, modelName, prismaClient) => {
  const baseSlug = generateSlug(baseName) || 'unnamed';
  let count = 0;
  let exists = true;

  while (exists) {
    const currentSlug = count === 0 ? baseSlug : `${baseSlug}-${count}`;
    const found = await prismaClient[modelName].findFirst({
      where: { slug: currentSlug }
    });
    
    if (!found) {
      return currentSlug;
    }
    count++;
  }
};
