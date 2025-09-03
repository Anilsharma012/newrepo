import { RequestHandler } from "express";
import { ObjectId } from "mongodb";
import { getDatabase } from "../db/mongodb";
import {
  ApiResponse,
  NpBanner,
  NpCategory,
  NpSubcategory,
} from "@shared/types";

// Utility: disable caching for instant frontend sync
function noStore(res: any) {
  res.setHeader(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, proxy-revalidate",
  );
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
}

// PUBLIC ENDPOINTS
export const getNpCategories: RequestHandler = async (req, res) => {
  try {
    const db = getDatabase();
    const filter: any = {};
    if (req.query.active !== undefined) {
      filter.active = req.query.active === "true";
    }

    const categories = await db
      .collection("np_categories")
      .find(filter)
      .sort({ sortOrder: 1, createdAt: -1 })
      .toArray();

    noStore(res);
    const response: ApiResponse<NpCategory[]> = {
      success: true,
      data: categories as unknown as NpCategory[],
    };
    res.json(response);
  } catch (error) {
    console.error("Error fetching NP categories:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to fetch categories" });
  }
};

export const getNpSubcategories: RequestHandler = async (req, res) => {
  try {
    const db = getDatabase();
    const filter: any = {};
    if (req.query.category) filter.category = req.query.category;
    if (req.query.active !== undefined)
      filter.active = req.query.active === "true";

    const subcategories = await db
      .collection("np_subcategories")
      .find(filter)
      .sort({ sortOrder: 1, createdAt: -1 })
      .toArray();

    noStore(res);
    const response: ApiResponse<NpSubcategory[]> = {
      success: true,
      data: subcategories as unknown as NpSubcategory[],
    };
    res.json(response);
  } catch (error) {
    console.error("Error fetching NP subcategories:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to fetch subcategories" });
  }
};

export const getNpBanners: RequestHandler = async (req, res) => {
  try {
    const db = getDatabase();
    const filter: any = {};
    if (req.query.active === "true" || req.query.active === "1") {
      filter.isActive = true;
    }

    const banners = await db
      .collection("np_banners")
      .find(filter)
      .sort({ sortOrder: 1, createdAt: -1 })
      .toArray();

    noStore(res);
    const response: ApiResponse<NpBanner[]> = {
      success: true,
      data: banners as unknown as NpBanner[],
    };
    res.json(response);
  } catch (error) {
    console.error("Error fetching NP banners:", error);
    res.status(500).json({ success: false, error: "Failed to fetch banners" });
  }
};

// ADMIN ENDPOINTS - CATEGORIES
export const adminGetNpCategories: RequestHandler = async (req, res) => {
  try {
    const db = getDatabase();
    const categories = await db
      .collection("np_categories")
      .find({})
      .sort({ sortOrder: 1, createdAt: -1 })
      .toArray();

    noStore(res);
    res.json({ success: true, data: { categories } });
  } catch (error) {
    console.error("Error fetching NP categories (admin):", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to fetch categories" });
  }
};

export const adminCreateNpCategory: RequestHandler = async (req, res) => {
  try {
    const db = getDatabase();
    const {
      name,
      slug,
      description = "",
      active = true,
      sortOrder = 999,
    } = req.body;

    if (!name || !slug) {
      return res
        .status(400)
        .json({ success: false, error: "Name and slug are required" });
    }

    const existing = await db.collection("np_categories").findOne({ slug });
    if (existing) {
      return res
        .status(400)
        .json({
          success: false,
          error: "Category with this slug already exists",
        });
    }

    const category: Omit<NpCategory, "_id"> = {
      name: name.trim(),
      slug: slug.trim(),
      description: description.trim(),
      active: !!active,
      sortOrder: Number(sortOrder) || 999,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection("np_categories").insertOne(category);
    noStore(res);
    res.json({ success: true, data: { _id: result.insertedId.toString() } });
  } catch (error) {
    console.error("Error creating NP category:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to create category" });
  }
};

export const adminUpdateNpCategory: RequestHandler = async (req, res) => {
  try {
    const db = getDatabase();
    const { categoryId } = req.params;

    if (!ObjectId.isValid(categoryId)) {
      return res
        .status(400)
        .json({ success: false, error: "Invalid category ID" });
    }

    const update: any = { ...req.body, updatedAt: new Date() };

    if (update.slug) {
      const exists = await db
        .collection("np_categories")
        .findOne({ slug: update.slug, _id: { $ne: new ObjectId(categoryId) } });
      if (exists)
        return res
          .status(400)
          .json({
            success: false,
            error: "Category with this slug already exists",
          });
    }

    const result = await db
      .collection("np_categories")
      .updateOne({ _id: new ObjectId(categoryId) }, { $set: update });

    if (result.matchedCount === 0)
      return res
        .status(404)
        .json({ success: false, error: "Category not found" });

    noStore(res);
    res.json({ success: true, data: { updated: true } });
  } catch (error) {
    console.error("Error updating NP category:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to update category" });
  }
};

export const adminDeleteNpCategory: RequestHandler = async (req, res) => {
  try {
    const db = getDatabase();
    const { categoryId } = req.params;
    if (!ObjectId.isValid(categoryId)) {
      return res
        .status(400)
        .json({ success: false, error: "Invalid category ID" });
    }

    const cat = await db
      .collection("np_categories")
      .findOne({ _id: new ObjectId(categoryId) });
    if (!cat)
      return res
        .status(404)
        .json({ success: false, error: "Category not found" });

    const subCount = await db
      .collection("np_subcategories")
      .countDocuments({ category: cat.slug });
    if (subCount > 0)
      return res
        .status(400)
        .json({
          success: false,
          error: "Cannot delete category with existing subcategories",
        });

    await db
      .collection("np_categories")
      .deleteOne({ _id: new ObjectId(categoryId) });

    noStore(res);
    res.json({ success: true, data: { deleted: true } });
  } catch (error) {
    console.error("Error deleting NP category:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to delete category" });
  }
};

// ADMIN ENDPOINTS - SUBCATEGORIES
export const adminGetNpSubcategories: RequestHandler = async (req, res) => {
  try {
    const db = getDatabase();
    const filter: any = {};
    if (req.query.category) filter.category = req.query.category;

    const subs = await db
      .collection("np_subcategories")
      .find(filter)
      .sort({ sortOrder: 1, createdAt: -1 })
      .toArray();

    noStore(res);
    res.json({ success: true, data: { subcategories: subs } });
  } catch (error) {
    console.error("Error fetching NP subcategories (admin):", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to fetch subcategories" });
  }
};

export const adminCreateNpSubcategory: RequestHandler = async (req, res) => {
  try {
    const db = getDatabase();
    const {
      category,
      slug,
      name,
      description = "",
      active = true,
      sortOrder = 999,
    } = req.body;

    if (!category || !slug || !name) {
      return res
        .status(400)
        .json({ success: false, error: "category, slug, name are required" });
    }

    const catExists = await db
      .collection("np_categories")
      .findOne({ slug: category });
    if (!catExists)
      return res
        .status(400)
        .json({ success: false, error: "Parent category not found" });

    const duplicate = await db
      .collection("np_subcategories")
      .findOne({ category, slug });
    if (duplicate)
      return res
        .status(400)
        .json({
          success: false,
          error: "Subcategory slug already exists in this category",
        });

    const sub: Omit<NpSubcategory, "_id"> = {
      category,
      slug: slug.trim(),
      name: name.trim(),
      description: description.trim(),
      active: !!active,
      sortOrder: Number(sortOrder) || 999,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection("np_subcategories").insertOne(sub);
    noStore(res);
    res.json({ success: true, data: { _id: result.insertedId.toString() } });
  } catch (error) {
    console.error("Error creating NP subcategory:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to create subcategory" });
  }
};

export const adminUpdateNpSubcategory: RequestHandler = async (req, res) => {
  try {
    const db = getDatabase();
    const { subcategoryId } = req.params;
    if (!ObjectId.isValid(subcategoryId)) {
      return res
        .status(400)
        .json({ success: false, error: "Invalid subcategory ID" });
    }

    const update: any = { ...req.body, updatedAt: new Date() };

    if (update.category) {
      const catExists = await db
        .collection("np_categories")
        .findOne({ slug: update.category });
      if (!catExists)
        return res
          .status(400)
          .json({ success: false, error: "Parent category not found" });
    }

    if (update.slug || update.category) {
      const existing = await db.collection("np_subcategories").findOne({
        category: update.category,
        slug: update.slug,
        _id: { $ne: new ObjectId(subcategoryId) },
      });
      if (existing)
        return res
          .status(400)
          .json({
            success: false,
            error: "Subcategory slug already exists in this category",
          });
    }

    const result = await db
      .collection("np_subcategories")
      .updateOne({ _id: new ObjectId(subcategoryId) }, { $set: update });

    if (result.matchedCount === 0)
      return res
        .status(404)
        .json({ success: false, error: "Subcategory not found" });

    noStore(res);
    res.json({ success: true, data: { updated: true } });
  } catch (error) {
    console.error("Error updating NP subcategory:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to update subcategory" });
  }
};

export const adminDeleteNpSubcategory: RequestHandler = async (req, res) => {
  try {
    const db = getDatabase();
    const { subcategoryId } = req.params;
    if (!ObjectId.isValid(subcategoryId)) {
      return res
        .status(400)
        .json({ success: false, error: "Invalid subcategory ID" });
    }

    const sub = await db
      .collection("np_subcategories")
      .findOne({ _id: new ObjectId(subcategoryId) });
    if (!sub)
      return res
        .status(404)
        .json({ success: false, error: "Subcategory not found" });

    await db
      .collection("np_subcategories")
      .deleteOne({ _id: new ObjectId(subcategoryId) });

    noStore(res);
    res.json({ success: true, data: { deleted: true } });
  } catch (error) {
    console.error("Error deleting NP subcategory:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to delete subcategory" });
  }
};

// ADMIN ENDPOINTS - BANNERS
export const adminGetNpBanners: RequestHandler = async (req, res) => {
  try {
    const db = getDatabase();
    const banners = await db
      .collection("np_banners")
      .find({})
      .sort({ sortOrder: 1, createdAt: -1 })
      .toArray();

    noStore(res);
    res.json({ success: true, data: { banners } });
  } catch (error) {
    console.error("Error fetching NP banners (admin):", error);
    res.status(500).json({ success: false, error: "Failed to fetch banners" });
  }
};

export const adminCreateNpBanner: RequestHandler = async (req, res) => {
  try {
    const db = getDatabase();
    const { title, imageUrl, link, isActive = true, sortOrder = 1 } = req.body;

    if (!title || !imageUrl || !link) {
      return res
        .status(400)
        .json({ success: false, error: "Missing required fields" });
    }

    const banner: Omit<NpBanner, "_id"> = {
      title: title.trim(),
      imageUrl: imageUrl.trim(),
      link: link.trim(),
      isActive: !!isActive,
      sortOrder: Number(sortOrder) || 1,
      createdAt: new Date(),
    };

    const result = await db.collection("np_banners").insertOne(banner);
    noStore(res);
    res.json({ success: true, data: { _id: result.insertedId.toString() } });
  } catch (error) {
    console.error("Error creating NP banner:", error);
    res.status(500).json({ success: false, error: "Failed to create banner" });
  }
};

export const adminUpdateNpBanner: RequestHandler = async (req, res) => {
  try {
    const db = getDatabase();
    const { bannerId } = req.params;
    if (!ObjectId.isValid(bannerId))
      return res
        .status(400)
        .json({ success: false, error: "Invalid banner ID" });

    const update: any = { ...req.body };

    const result = await db
      .collection("np_banners")
      .updateOne({ _id: new ObjectId(bannerId) }, { $set: update });

    if (result.matchedCount === 0)
      return res
        .status(404)
        .json({ success: false, error: "Banner not found" });

    noStore(res);
    res.json({ success: true, data: { updated: true } });
  } catch (error) {
    console.error("Error updating NP banner:", error);
    res.status(500).json({ success: false, error: "Failed to update banner" });
  }
};

export const adminDeleteNpBanner: RequestHandler = async (req, res) => {
  try {
    const db = getDatabase();
    const { bannerId } = req.params;
    if (!ObjectId.isValid(bannerId))
      return res
        .status(400)
        .json({ success: false, error: "Invalid banner ID" });

    const result = await db
      .collection("np_banners")
      .deleteOne({ _id: new ObjectId(bannerId) });
    if (result.deletedCount === 0)
      return res
        .status(404)
        .json({ success: false, error: "Banner not found" });

    noStore(res);
    res.json({ success: true, data: { deleted: true } });
  } catch (error) {
    console.error("Error deleting NP banner:", error);
    res.status(500).json({ success: false, error: "Failed to delete banner" });
  }
};
