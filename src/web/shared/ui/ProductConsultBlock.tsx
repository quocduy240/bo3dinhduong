import { ConsultButton } from "./ConsultButton";
import { ConsultPhones } from "./ConsultPhones";

/** Khối sản phẩm cuối bài: luôn kèm nhãn phân loại và câu khuyến cáo theo quy định. */
export function ProductConsultBlock({ medium }: { medium: string }) {
  return (
    <aside className="my-10 rounded-3xl bg-deep p-6 text-white">
      <p className="text-lg font-extrabold">Muốn dùng thử nhưng chưa chắc có hợp không?</p>
      <p className="mt-1 text-[#d5ead6]">Thực Dưỡng Phúc Thọ, cửa hàng thực dưỡng đã đăng ký với Bộ Công Thương, tư vấn cách bắt đầu và liều phù hợp với thể trạng của bạn. Đây cũng là nơi Duy Vo hay mua bộ 3 để dùng.</p>
      <ConsultButton medium={medium} className="mt-4 w-full sm:w-auto" />
      <p className="mt-4 text-sm text-[#d5ead6]">Hoặc nhắn Zalo, gọi tư vấn trực tiếp:</p>
      <div className="mt-2"><ConsultPhones medium={medium} /></div>
      <p className="mt-3 text-xs text-[#bcd6c0]">Thực phẩm bổ sung. Thông tin sản phẩm theo hồ sơ công bố của đơn vị nhập khẩu. Sản phẩm này không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh.</p>
    </aside>
  );
}
