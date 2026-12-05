import Collection from "../models/collection.model.js";
import cloudinary from "../lib/cloudinary.js"; 

const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

export const MARQUEE_DEFAULTS = {
  enabled: false,
  position: "below",
  bgColor: "#000000",
  thickness: 44,
  text: "LUNALE FASHION -",
};

/**
 * Chuẩn hoá cấu hình chữ chạy:
 *  - màu phải là hex
 *  - độ dày kẹp 20..120px
 *  - nội dung tự thêm dấu "-" ở cuối để nối vòng lặp liền mạch
 */
export const normalizeMarquee = (input) => {
  const src = input && typeof input === "object" ? input : {};

  let text = String(src.text ?? "").trim().slice(0, 200);
  if (text && !text.endsWith("-")) text = `${text} -`;

  return {
    enabled: Boolean(src.enabled),
    position: ["above", "below", "both"].includes(src.position) ? src.position : "below",
    bgColor: HEX_COLOR.test(String(src.bgColor || "")) ? String(src.bgColor) : "#000000",
    thickness: Math.min(120, Math.max(20, Number(src.thickness) || MARQUEE_DEFAULTS.thickness)),
    text: text || MARQUEE_DEFAULTS.text,
  };
};


export const getAllCollections = async (req, res) => {
  try {
    const isAdmin =
      req.user && (req.user.role === "admin" || req.user.role === "controller");

    // Khách: bỏ qua bộ sưu tập đang ẩn. Admin: thấy tất cả.
    const filter = isAdmin ? {} : { isHidden: { $ne: true } };

    const collections = await Collection.find(filter)
      .select("-products") 
      .lean()
      .sort({ createdAt: -1 });
    res.json(collections);
  } catch (err) {
    console.error("❌ Lỗi getAllCollections:", err);
    res.status(500).json({ message: "Server error" });
  }
};


export const getCollectionById = async (req, res) => {
  try {
    const collection = await Collection.findById(req.params.id)
      .populate({
         path: "products",
         select: "name price image isSale salePercentage isPreOrder category productLink",
      });
      
    if (!collection) return res.status(404).json({ message: "Not found" });

    const isAdmin =
      req.user && (req.user.role === "admin" || req.user.role === "controller");

    // BST đang ẩn: khách không được xem (kể cả khi có link trực tiếp)
    if (collection.isHidden && !isAdmin) {
      return res.status(404).json({ message: "Not found" });
    }

    res.json(collection);
  } catch (err) {
    console.error("❌ Lỗi getCollectionById:", err);
    res.status(500).json({ message: "Server error" });
  }
};


export const createCollection = async (req, res) => {
  try {
    
    const { 
        name, description, coverMedia, gradientFrom, gradientTo,
        isSpecial, specialPosition, 
        mobileWidth, mobileHeight, desktopWidth, desktopHeight,
        isFullSize, hideName, hideDescription, marquee, isHidden
    } = req.body;

    let mediaUrl = "";
    let mediaType = "image"; 

    
    if (coverMedia && coverMedia.url) {
        if (coverMedia.url.startsWith("data:")) {
            try {
                const uploadResponse = await cloudinary.uploader.upload(coverMedia.url, {
                    folder: "collections",
                    resource_type: "auto" 
                });
                mediaUrl = uploadResponse.secure_url;
                mediaType = uploadResponse.resource_type; 
            } catch (uploadError) {
                console.error("❌ Lỗi upload Cloudinary:", uploadError);
                return res.status(500).json({ message: "Lỗi khi upload ảnh/video" });
            }
        } else {
            mediaUrl = coverMedia.url;
            mediaType = coverMedia.type || "image";
        }
    }

    const newCol = await Collection.create({
      name,
      description,
      coverMedia: {
          url: mediaUrl,
          type: mediaType
      },
      gradientFrom: gradientFrom || "#3b82f6",
      gradientTo: gradientTo || "#06b6d4",
      products: [],
      
      isSpecial: isSpecial || false,
      specialPosition: specialPosition || "below_featured",
      mobileWidth: mobileWidth || 100,
      mobileHeight: mobileHeight || 400,
      desktopWidth: desktopWidth || 100,
      desktopHeight: desktopHeight || 600,
      isFullSize: isFullSize || false,
      hideName: hideName || false,
      hideDescription: hideDescription || false,
      marquee: normalizeMarquee(marquee),
      isHidden: Boolean(isHidden),
    });

    res.status(201).json(newCol);
  } catch (err) {
    console.error("❌ Lỗi createCollection:", err);
    res.status(500).json({ message: "Server error" });
  }
};


export const updateCollection = async (req, res) => {
  try {
    const { 
        name, description, coverMedia, gradientFrom, gradientTo,
        isSpecial, specialPosition, 
        mobileWidth, mobileHeight, desktopWidth, desktopHeight,
        isFullSize, hideName, hideDescription, marquee, isHidden
    } = req.body;

    const collection = await Collection.findById(req.params.id);

    if (!collection) {
      return res.status(404).json({ message: "Collection not found" });
    }

    
    collection.name = name || collection.name;
    collection.description = description || collection.description;
    collection.gradientFrom = gradientFrom || collection.gradientFrom;
    collection.gradientTo = gradientTo || collection.gradientTo;

    
    if (isSpecial !== undefined) collection.isSpecial = isSpecial;
    if (specialPosition !== undefined) collection.specialPosition = specialPosition;
    if (mobileWidth !== undefined) collection.mobileWidth = mobileWidth;
    if (mobileHeight !== undefined) collection.mobileHeight = mobileHeight;
    if (desktopWidth !== undefined) collection.desktopWidth = desktopWidth;
    if (desktopHeight !== undefined) collection.desktopHeight = desktopHeight;
    if (isFullSize !== undefined) collection.isFullSize = isFullSize;
    if (hideName !== undefined) collection.hideName = hideName;
    if (hideDescription !== undefined) collection.hideDescription = hideDescription;
    if (marquee !== undefined) collection.marquee = normalizeMarquee(marquee);
    if (isHidden !== undefined) collection.isHidden = Boolean(isHidden);

    
    if (coverMedia && coverMedia.url) {
      if (coverMedia.url.startsWith("data:")) {
        try {
            const uploadResponse = await cloudinary.uploader.upload(coverMedia.url, {
                folder: "collections",
                resource_type: "auto"
            });
            collection.coverMedia = {
                url: uploadResponse.secure_url,
                type: uploadResponse.resource_type
            };
        } catch (error) {
            console.error("❌ Lỗi upload update:", error);
            return res.status(500).json({ message: "Upload failed" });
        }
      } else {
        collection.coverMedia = coverMedia; 
      }
    }

    const updatedCollection = await collection.save();
    res.json(updatedCollection);
  } catch (err) {
    console.error("❌ Lỗi updateCollection:", err);
    res.status(500).json({ message: "Server error" });
  }
};


export const deleteCollection = async (req, res) => {
  try {
    const collection = await Collection.findById(req.params.id);
    if (!collection) return res.status(404).json({ message: "Not found" });

    if (collection.coverMedia && collection.coverMedia.url) {
        try {
            const url = collection.coverMedia.url;
            const publicId = url.split("/").pop().split(".")[0];
            await cloudinary.uploader.destroy("collections/" + publicId);
        } catch (e) {
            console.log("Ignored cloud delete error");
        }
    }

    await Collection.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted successfully" });
  } catch (err) {
    console.error("❌ Lỗi deleteCollection:", err);
    res.status(500).json({ message: "Server error" });
  }
};


export const addProductToCollection = async (req, res) => {
  try {
    const { id } = req.params;
    const product = req.body;
    
    const collection = await Collection.findById(id);
    if (!collection) return res.status(404).json({ message: "Not found" });

    const exists = collection.products.some((p) => p.toString() === product._id || p._id?.toString() === product._id);
    
    if (exists) {
      return res.status(400).json({ message: "Sản phẩm đã tồn tại trong collection" });
    }

    collection.products.push(product); 
    
    await collection.save();
    res.json(collection);
  } catch (err) {
    console.error("❌ Lỗi addProductToCollection:", err);
    res.status(500).json({ message: "Server error" });
  }
};


export const removeProductFromCollection = async (req, res) => {
  try {
    const { id, productId } = req.params;
    const collection = await Collection.findById(id);
    if (!collection) return res.status(404).json({ message: "Not found" });

    collection.products = collection.products.filter((p) => 
        p._id.toString() !== productId && p.toString() !== productId
    );
    
    await collection.save();
    res.json(collection);
  } catch (err) {
    console.error("❌ Lỗi removeProductFromCollection:", err);
    res.status(500).json({ message: "Server error" });
  }
};