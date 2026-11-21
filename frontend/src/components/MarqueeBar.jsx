import { motion } from "framer-motion";

/** Chọn màu chữ (trắng/đen) tương phản với màu nền */
const getTextColor = (hex) => {
  let h = String(hex || "#000000").replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (h.length !== 6) return "#ffffff";

  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  return luminance > 0.62 ? "#111111" : "#ffffff";
};

/**
 * Thanh chữ chạy dùng cho bộ sưu tập đặc biệt.
 * - text: nội dung đã kết thúc bằng "-"
 * - bgColor: màu nền
 * - thickness: độ dày thanh (px)
 */
const MarqueeBar = ({
  text = "",
  bgColor = "#000000",
  thickness = 44,
  speed = 26,
  className = "",
}) => {
  const raw = String(text || "").trim();
  // Tự thêm dấu "-" ở cuối để nối vòng liền mạch (giống server)
  const content = raw && !raw.endsWith("-") ? `${raw} -` : raw;
  if (!content) return null;

  const height = Math.min(120, Math.max(20, Number(thickness) || 44));
  const color = getTextColor(bgColor);
  const fontSize = Math.max(11, Math.min(30, Math.round(height * 0.36)));

  // Nhân bản đủ dài để chuỗi luôn phủ hết màn hình -> cuộn liền mạch
  const loopText = Array(8).fill(content).join(" ");

  const textStyle = {
    fontSize,
    color,
    letterSpacing: "0.18em",
    fontWeight: 600,
    textTransform: "uppercase",
  };

  return (
    <div
      className={`overflow-hidden flex items-center select-none ${className}`}
      style={{ backgroundColor: bgColor, height }}
      aria-hidden="true"
    >
      <motion.div
        className="whitespace-nowrap flex w-max"
        animate={{ x: ["0%", "-50%"] }}
        transition={{
          ease: "linear",
          duration: Number(speed) || 26,
          repeat: Infinity,
        }}
      >
        <span className="pr-2" style={textStyle}>
          {loopText}
        </span>
        <span className="pr-2" style={textStyle}>
          {loopText}
        </span>
      </motion.div>
    </div>
  );
};

export default MarqueeBar;
