
import { describe, it, expect } from "vitest";

import {
  createProductSchema,
  updateStockSchema,
  productIdSchema,
  paginationSchema,
} from "../../services/inventory-service/src/validators/product.validator";

const validProduct = {
  name: "Wireless Headphones",
  description: "Bluetooth headphones",
  sku: "TEST001",
  price: 2499.99,
  available_stock: 100,
};

describe("Product validation", () => {
  it("accepts a valid product", () => {
    expect(
      createProductSchema.safeParse(validProduct).success
    ).toBe(true);
  });

  it("defaults available stock to zero", () => {
    const { available_stock, ...product } = validProduct;

    expect(
      createProductSchema.parse(product).available_stock
    ).toBe(0);
  });

  it("allows optional description", () => {
    const { description, ...product } = validProduct;

    expect(
      createProductSchema.safeParse(product).success
    ).toBe(true);
  });

  it.each(["", "   ", "a".repeat(256)])(
    "rejects invalid product name",
    (name) => {
      expect(
        createProductSchema.safeParse({
          ...validProduct,
          name,
        }).success
      ).toBe(false);
    }
  );

  it.each(["", "   ", "a".repeat(101)])(
    "rejects invalid SKU",
    (sku) => {
      expect(
        createProductSchema.safeParse({
          ...validProduct,
          sku,
        }).success
      ).toBe(false);
    }
  );

  it.each([-1, 10.123, 10000000000, "2499"])(
    "rejects invalid price: %s",
    (price) => {
      expect(
        createProductSchema.safeParse({
          ...validProduct,
          price,
        }).success
      ).toBe(false);
    }
  );

  it.each([0, 0.01, 2499.99])(
    "accepts valid price: %s",
    (price) => {
      expect(
        createProductSchema.safeParse({
          ...validProduct,
          price,
        }).success
      ).toBe(true);
    }
  );

  it.each([-1, 1.5, 2147483648, "100"])(
    "rejects invalid available stock: %s",
    (available_stock) => {
      expect(
        createProductSchema.safeParse({
          ...validProduct,
          available_stock,
        }).success
      ).toBe(false);
    }
  );

  it("accepts maximum integer stock", () => {
    expect(
      createProductSchema.safeParse({
        ...validProduct,
        available_stock: 2147483647,
      }).success
    ).toBe(true);
  });

  it("rejects oversized description", () => {
    expect(
      createProductSchema.safeParse({
        ...validProduct,
        description: "a".repeat(5001),
      }).success
    ).toBe(false);
  });

  it("rejects unexpected reserved_stock field", () => {
    expect(
      createProductSchema.safeParse({
        ...validProduct,
        reserved_stock: 50,
      }).success
    ).toBe(false);
  });
});

describe("Stock update validation", () => {
  it.each([1, 100, 2147483647])(
    "accepts valid stock quantity: %s",
    (quantity) => {
      expect(
        updateStockSchema.safeParse({ quantity }).success
      ).toBe(true);
    }
  );

  it.each([0, -1, 1.5, 2147483648, "10"])(
    "rejects invalid stock quantity: %s",
    (quantity) => {
      expect(
        updateStockSchema.safeParse({ quantity }).success
      ).toBe(false);
    }
  );
});

describe("Product UUID and pagination", () => {
  it("accepts valid UUID", () => {
    expect(
      productIdSchema.safeParse(
        "13693577-835c-4c29-abad-26814155e84e"
      ).success
    ).toBe(true);
  });

  it("rejects invalid UUID", () => {
    expect(
      productIdSchema.safeParse("invalid").success
    ).toBe(false);
  });

  it("applies pagination defaults", () => {
    expect(paginationSchema.parse({})).toEqual({
      page: 1,
      limit: 10,
    });
  });

  it("rejects excessive page size", () => {
    expect(
      paginationSchema.safeParse({ limit: 101 }).success
    ).toBe(false);
  });
});
