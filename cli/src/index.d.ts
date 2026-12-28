export declare const VERSION: string;

export declare class AlshhbaaError extends Error {
  status: number;
  code:
    | 'error' | 'timeout' | 'network' | 'unauthorized' | 'not_found'
    | 'rate_limited' | 'http' | 'invalid_response' | 'tool_error';
  /** Seconds to wait, when the server gives them. */
  retryAfter?: number;
}

export type Locale = 'ar' | 'en';

export interface ProductSummary {
  id: number;
  name: string;
  slug: string;
  sku: string;
  /** SAR, 15% VAT included. */
  price: number;
  salePrice: number | null;
  priceIncludesVat: boolean;
  description: string;
  inStock: boolean;
  url: string;
  image: string;
}

export interface ProductPage {
  products: ProductSummary[];
  total: number;
  pagination: { limit: number; nextCursor: string | null; hasMore: boolean };
}

export interface CentimetreRange {
  min: number;
  ideal: number;
  max: number;
}

export interface SizeAdvice {
  space: string;
  usedMetres: { length: number; width?: number; height: number };
  /** No height was given, so a usual ceiling was used. */
  ceilingAssumed: boolean;
  chandeliers: number;
  diameterCm: CentimetreRange;
  heightCm: CentimetreRange;
  floorToBottomCm: number;
  ceilingTooLow: boolean;
  lumensEach: number;
  calculatorUrl: string;
  products: Array<{
    id: number;
    name: string;
    sku: string;
    slug: string;
    /** SAR including VAT; null when priced on request. */
    price: number | null;
    diameterCm: number;
    heightCm: number | null;
    fit: 'ideal' | 'near';
    url: string;
  }>;
}

export interface PreparedMessage {
  message: string;
  whatsappUrl: string;
  items: Array<{ productId: number; name: string; sku: string; quantity: number; price: number | null; url: string }>;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  sku: string;
  price: number;
  priceFormatted: string;
  currency: 'SAR';
  priceIncludesVat: boolean;
  inStock: boolean;
  stockQuantity: number;
  description: string;
  url: string;
  images: string[];
}

export interface Category { id: number; name: string; slug: string; url: string }

export interface CartQuote {
  items: Array<{
    productId: number;
    name: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    isFreeShipping: boolean;
    stockQuantity: number;
    url: string;
  }>;
  subtotalWithVat: number;
  vatIncluded: number;
  shipping: number;
  total: number;
  currency: 'SAR';
  checkoutUrl: string;
}

export interface Project {
  slug: string;
  title: string;
  titleAr: string;
  category: string;
  location: string;
  url: string;
  urlAr: string;
}

export interface ClientOptions {
  shopUrl?: string;
  siteUrl?: string;
  statusUrl?: string;
  timeoutMs?: number;
  fetch?: typeof fetch;
}

export interface Client {
  searchProducts(options?: {
    query?: string;
    category?: string;
    /** SAR, VAT included. */
    maxPrice?: number;
    inStock?: boolean;
    limit?: number;
    cursor?: string;
  }): Promise<ProductPage>;
  getProduct(idOrSlug: string | number): Promise<Product>;
  listCategories(options?: { limit?: number }): Promise<Category[]>;
  quoteCart(items: Array<{ product: string | number; quantity?: number }>): Promise<CartQuote>;
  recommendSize(options: {
    space?: 'room' | 'majlis' | 'dining' | 'stairwell' | 'dome' | 'hall';
    /** Metres. For a dome, its diameter. */
    length: number;
    /** Metres. Not needed for a dome. */
    width?: number;
    height?: number;
    maxPrice?: number;
    limit?: number;
  }): Promise<SizeAdvice>;
  prepareMessage(
    items: Array<{ product: string | number; quantity?: number }>,
    options?: { note?: string },
  ): Promise<PreparedMessage>;
  searchCities(options?: { query?: string; limit?: number }): Promise<Array<{ id: string; label: string; value: string }>>;
  getOrderStatus(options: { id: string | number; token: string }): Promise<Record<string, unknown>>;
  listProjects(options?: { category?: string; limit?: number; cursor?: string }): Promise<{
    total: number;
    limit: number;
    next_cursor: string | null;
    projects: Project[];
  }>;
  searchProjects(options: { query: string; locale?: Locale; limit?: number }): Promise<Array<Record<string, unknown>>>;
  getPricing(options?: { locale?: Locale }): Promise<Record<string, unknown>>;
  getContact(): Promise<Record<string, unknown>>;
  getStatus(): Promise<Record<string, unknown>>;
}

export declare function createClient(options?: ClientOptions): Client;
