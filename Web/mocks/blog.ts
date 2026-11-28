import { BlogPost, BlogCategory } from "@/types/blog";

export const MOCK_BLOG_CATEGORIES: BlogCategory[] = [
  { name: "Tất cả", slug: "all", count: 12 },
  { name: "Đánh giá chi tiết", slug: "danh-gia", count: 4 },
  { name: "So sánh máy", slug: "so-sanh", count: 3 },
  { name: "Tư vấn mua sắm", slug: "tu-van", count: 3 },
  { name: "Công nghệ & ABSA", slug: "cong-nghe", count: 2 },
];

export const MOCK_BLOG_POSTS: BlogPost[] = [
  {
    id: "post-1",
    slug: "danh-gia-thuc-te-iphone-16-pro-max-qua-goc-nhin-absa",
    title: "Đánh giá thực tế iPhone 16 Pro Max qua 1.200 nhận xét cộng đồng (ABSA)",
    excerpt: "Thay vì chỉ dựa vào thông số kỹ thuật, hệ thống ABSA phân tích hơn 1.200 đánh giá thực tế của người dùng: Thời lượng pin và camera tele đạt 4.8/5, trong khi nhiệt độ sạc nhanh nhận phản hồi trung lập.",
    category: "Đánh giá chi tiết",
    categorySlug: "danh-gia",
    coverImage: "/images/blog/iphone-16-review.webp",
    author: {
      name: "Trần Anh Tuấn",
      role: "Chuyên gia phân tích dữ liệu phần cứng",
    },
    publishedAt: "2026-11-20T08:30:00Z",
    readTimeMinutes: 5,
    isFeatured: true,
    isWeeklyMostRead: true,
    tags: ["iPhone 16 Pro Max", "ABSA", "Đánh giá pin", "Camera"],
    relatedPhones: [
      {
        id: "phone-1",
        name: "iPhone 16 Pro Max 256GB",
        slug: "iphone-16-pro-max-256gb",
        price: 34990000,
        originalPrice: 36990000,
        image: "/images/phones/iphone-16-pro-max.webp",
        absaScore: 4.7,
        topAspect: {
          name: "Thời lượng pin",
          score: 4.8,
          sentiment: "positive",
        },
      },
      {
        id: "phone-2",
        name: "Samsung Galaxy S24 Ultra 256GB",
        slug: "samsung-galaxy-s24-ultra-256gb",
        price: 29990000,
        originalPrice: 33990000,
        image: "/images/phones/galaxy-s24-ultra.webp",
        absaScore: 4.6,
        topAspect: {
          name: "Hiệu năng đa nhiệm",
          score: 4.7,
          sentiment: "positive",
        },
      },
    ],
    content: `
      <h2>1. Vì sao cần phân tích ABSA thay vì chỉ xem thông số?</h2>
      <p>Khi một chiếc flagship mới ra mắt, bảng thông số luôn tràn ngập những con số ấn tượng: chip thế hệ mới nhất, cảm biến kích thước lớn, sạc công suất cao. Tuy nhiên, trải nghiệm cầm máy hàng ngày của người dùng thực tế mới là thước đo chính xác nhất.</p>
      <p>Hệ thống Aspect-Based Sentiment Analysis (ABSA) của Phone Store đã tự động trích xuất và phân loại các khía cạnh cốt lõi từ 1.200 đánh giá đã xác thực mua hàng:</p>
      <ul>
        <li><strong>Thời lượng pin & sử dụng on-screen:</strong> 4.8 / 5.0 (Tích cực chiếm 91%). Đa số người dùng xác nhận máy trụ vững hơn 8.5 giờ on-screen hỗn hợp.</li>
        <li><strong>Khả năng quay chụp chân dung & tele 5x:</strong> 4.7 / 5.0 (Tích cực chiếm 89%). Khả năng xử lý viền tóc và màu da được khen ngợi tự nhiên.</li>
        <li><strong>Nhiệt độ khi sạc nhanh và chơi game nặng:</strong> 3.6 / 5.0 (Trung lập). Khu vực gần cụm camera ấm lên rõ rệt khi tải game đồ họa cao trên 30 phút.</li>
      </ul>
    `,
  },
  {
    id: "post-2",
    slug: "so-sanh-galaxy-s24-ultra-va-iphone-16-pro-max-absa",
    title: "So sánh Galaxy S24 Ultra vs iPhone 16 Pro Max: Cộng đồng đánh giá khía cạnh nào cao hơn?",
    excerpt: "Đối đầu trực tiếp giữa hai siêu phẩm hàng đầu: S24 Ultra vượt trội ở khía cạnh màn hình chống chói và bút S-Pen, trong khi iPhone 16 Pro Max dẫn đầu về quay video và độ mượt mà ứng dụng.",
    category: "So sánh máy",
    categorySlug: "so-sanh",
    coverImage: "/images/blog/s24u-vs-ip16pm.webp",
    author: {
      name: "Nguyễn Minh Hoàng",
      role: "Biên tập viên công nghệ",
    },
    publishedAt: "2026-11-18T14:15:00Z",
    readTimeMinutes: 6,
    isFeatured: false,
    isWeeklyMostRead: true,
    tags: ["So sánh", "Galaxy S24 Ultra", "iPhone 16 Pro Max"],
    content: `
      <h2>Cuộc đua giữa hai gã khổng lồ</h2>
      <p>Cả Galaxy S24 Ultra và iPhone 16 Pro Max đều đại diện cho đỉnh cao công nghệ di động hiện tại. Thay vì tranh cãi lý thuyết, hãy cùng phân tích điểm số ABSA từ hàng nghìn khách hàng thực tế.</p>
    `,
  },
  {
    id: "post-3",
    slug: "huong-dan-chon-smartphone-gaming-khong-lo-nong-may",
    title: "Bí quyết chọn smartphone chơi game mượt mà không lo quá nhiệt năm 2026",
    excerpt: "Cách đọc các khía cạnh tản nhiệt, độ ổn định khung hình FPS và dung lượng pin thực tế qua hệ thống gợi ý Phone Store trước khi quyết định xuống tiền.",
    category: "Tư vấn mua sắm",
    categorySlug: "tu-van",
    coverImage: "/images/blog/gaming-phone-guide.webp",
    author: {
      name: "Lê Quốc Bảo",
      role: "Reviewer thiết bị di động",
    },
    publishedAt: "2026-11-15T09:00:00Z",
    readTimeMinutes: 4,
    isFeatured: false,
    isWeeklyMostRead: true,
    tags: ["Gaming Phone", "Tản nhiệt", "Tư vấn mua máy"],
    content: `
      <h2>Khía cạnh tản nhiệt: Điểm yếu chí mạng của nhiều flagship</h2>
      <p>Nhiều người dùng chỉ chú ý đến điểm benchmark Antutu hay Geekbench mà quên mất rằng con chip mạnh đến đâu cũng sẽ bị bóp xung nếu nhiệt độ vượt quá 45°C.</p>
    `,
  },
  {
    id: "post-4",
    slug: "cong-nghe-absa-hoat-dong-nhu-the-nao",
    title: "Công nghệ ABSA là gì? Cách Phone Store bóc tách từng khía cạnh đánh giá",
    excerpt: "Tìm hiểu kiến trúc mô hình học máy xử lý ngôn ngữ tự nhiên tiếng Việt, giúp biến hàng vạn bình luận thô thành các chỉ số điểm khía cạnh minh bạch và khách quan.",
    category: "Công nghệ & ABSA",
    categorySlug: "cong-nghe",
    coverImage: "/images/blog/absa-explained.webp",
    author: {
      name: "Trần Anh Tuấn",
      role: "Chuyên gia phân tích dữ liệu phần cứng",
    },
    publishedAt: "2026-11-12T10:00:00Z",
    readTimeMinutes: 7,
    isFeatured: false,
    isWeeklyMostRead: false,
    tags: ["ABSA", "AI", "Machine Learning", "NLP Tiếng Việt"],
    content: `
      <h2>Bóc tách cảm xúc đa khía cạnh (Aspect-Based Sentiment Analysis)</h2>
      <p>Một nhận xét như: 'Máy chụp ảnh đẹp, màn hình rực rỡ nhưng pin tụt nhanh và máy khá nóng' chứa đựng cả cảm xúc khen ngợi lẫn phàn nàn trên các phần cứng khác nhau.</p>
    `,
  },
  {
    id: "post-5",
    slug: "top-5-dien-thoai-chup-anh-dep-nhat-tam-gia-15-trieu",
    title: "Top 5 điện thoại chụp ảnh đẹp nhất tầm giá 15 triệu được cộng đồng chấm điểm cao",
    excerpt: "Tổng hợp các mẫu smartphone cận cao cấp sở hữu cảm biến chống rung OIS, thuật toán xử lý chân dung xuất sắc và điểm hài lòng camera ABSA trên 4.5 sao.",
    category: "Tư vấn mua sắm",
    categorySlug: "tu-van",
    coverImage: "/images/blog/top-camera-phones.webp",
    author: {
      name: "Nguyễn Minh Hoàng",
      role: "Biên tập viên công nghệ",
    },
    publishedAt: "2026-11-10T11:20:00Z",
    readTimeMinutes: 5,
    isFeatured: false,
    isWeeklyMostRead: false,
    tags: ["Camera phone", "Tầm giá 15 triệu", "Tư vấn"],
    content: `
      <h2>Phân khúc 15 triệu: Điểm giao hoàn hảo giữa giá thành và chất lượng camera</h2>
      <p>Người dùng không nhất thiết phải chi hơn 30 triệu đồng để có được những bức ảnh chất lượng cao.</p>
    `,
  },
  {
    id: "post-6",
    slug: "danh-gia-xiaomi-14-trai-nghiem-sau-6-thang",
    title: "Đánh giá Xiaomi 14 sau 6 tháng sử dụng: Ống kính Leica và kích thước nhỏ gọn",
    excerpt: "Một trong những mẫu smartphone nhỏ gọn hiếm hoi trang bị cấu hình đỉnh bảng. Liệu thời lượng pin có đáp ứng đủ cho người dùng cường độ cao?",
    category: "Đánh giá chi tiết",
    categorySlug: "danh-gia",
    coverImage: "/images/blog/xiaomi-14-review.webp",
    author: {
      name: "Lê Quốc Bảo",
      role: "Reviewer thiết bị di động",
    },
    publishedAt: "2026-11-05T15:40:00Z",
    readTimeMinutes: 5,
    isFeatured: false,
    isWeeklyMostRead: false,
    tags: ["Xiaomi 14", "Leica", "Đánh giá chi tiết"],
    content: `
      <h2>Nhỏ gọn nhưng đầy nội lực</h2>
      <p>Với kích thước màn hình 6.36 inch viền siêu mỏng, Xiaomi 14 mang lại cảm giác cầm nắm đầm chắc và thoải mái bằng một tay.</p>
    `,
  },
  {
    id: "post-7",
    slug: "thu-nghiem-thoi-luong-pin-10-smartphone-ban-chay",
    title: "Thử nghiệm thời lượng pin 10 mẫu smartphone bán chạy: Kết quả đo đạc thực tế",
    excerpt: "Bảng so sánh thời gian on-screen liên tục khi lướt web, xem video 4K và chơi game nặng giữa các dòng máy pin 5.000mAh và 5.500mAh phổ biến hiện nay.",
    category: "Đánh giá chi tiết",
    categorySlug: "danh-gia",
    coverImage: "/images/blog/battery-test.webp",
    author: {
      name: "Trần Anh Tuấn",
      role: "Chuyên gia phân tích dữ liệu phần cứng",
    },
    publishedAt: "2026-11-01T09:10:00Z",
    readTimeMinutes: 6,
    isFeatured: false,
    isWeeklyMostRead: false,
    tags: ["Thử nghiệm pin", "Pin trâu", "Đánh giá"],
    content: `
      <h2>Phương pháp đo đạc chuẩn hóa</h2>
      <p>Tất cả 10 mẫu smartphone đều được thiết lập độ sáng màn hình 200 nits, kết nối Wi-Fi 6 và sử dụng cùng một kịch bản đo kiểm liên tục.</p>
    `,
  },
  {
    id: "post-8",
    slug: "so-sanh-snapdragon-8-gen-3-va-dimensity-9300-plus",
    title: "Snapdragon 8 Gen 3 vs Dimensity 9300+: Chipset nào kiểm soát nhiệt độ tốt hơn?",
    excerpt: "Điểm số benchmark và phân tích cảm xúc ABSA về khía cạnh tản nhiệt: MediaTek đã thực sự đuổi kịp Qualcomm trong việc tối ưu trải nghiệm lâu dài?",
    category: "So sánh máy",
    categorySlug: "so-sanh",
    coverImage: "/images/blog/chip-comparison.webp",
    author: {
      name: "Lê Quốc Bảo",
      role: "Reviewer thiết bị di động",
    },
    publishedAt: "2026-10-28T16:20:00Z",
    readTimeMinutes: 5,
    isFeatured: false,
    isWeeklyMostRead: false,
    tags: ["Snapdragon", "Dimensity", "Hiệu năng"],
    content: `
      <h2>Cuộc đối đầu vi xử lý 4nm đỉnh cao</h2>
      <p>Cả hai vi xử lý đều mang lại sức mạnh đồ họa vượt trội, nhưng mức độ tỏa nhiệt trên các mẫu máy thương mại có sự khác biệt rõ rệt.</p>
    `,
  },
  {
    id: "post-9",
    slug: "kinh-nghiem-chon-mua-dien-thoai-cu-tranh-loi",
    title: "Kinh nghiệm chọn mua điện thoại cũ: Cách đọc đánh giá khía cạnh để tránh máy lỗi",
    excerpt: "Hướng dẫn sử dụng hệ thống lọc ABSA để phát hiện các dòng máy có tiền sử lỗi màn hình sọc, pin chai nhanh hoặc cảm biến camera dễ trầy xước.",
    category: "Tư vấn mua sắm",
    categorySlug: "tu-van",
    coverImage: "/images/blog/used-phone-guide.webp",
    author: {
      name: "Nguyễn Minh Hoàng",
      role: "Biên tập viên công nghệ",
    },
    publishedAt: "2026-10-25T11:00:00Z",
    readTimeMinutes: 5,
    isFeatured: false,
    isWeeklyMostRead: false,
    tags: ["Điện thoại cũ", "Tư vấn", "Kinh nghiệm"],
    content: `
      <h2>Kiểm tra trước khi xuống tiền</h2>
      <p>Mua điện thoại đã qua sử dụng là giải pháp tiết kiệm, nhưng đòi hỏi người mua phải nắm rõ điểm yếu cố hữu của từng model.</p>
    `,
  },
  {
    id: "post-10",
    slug: "man-hinh-120hz-va-60hz-su-khac-biet-thuc-te",
    title: "Màn hình 120Hz vs 60Hz: Người dùng thực tế đánh giá độ chênh lệch thế nào?",
    excerpt: "Khảo sát hơn 800 người dùng chuyển từ màn hình tần số quét tiêu chuẩn 60Hz lên 120Hz LTPO: Độ mượt mà có xứng đáng với mức tiêu hao pin tăng thêm?",
    category: "Công nghệ & ABSA",
    categorySlug: "cong-nghe",
    coverImage: "/images/blog/screen-refresh-rate.webp",
    author: {
      name: "Trần Anh Tuấn",
      role: "Chuyên gia phân tích dữ liệu phần cứng",
    },
    publishedAt: "2026-10-20T14:30:00Z",
    readTimeMinutes: 4,
    isFeatured: false,
    isWeeklyMostRead: false,
    tags: ["Màn hình 120Hz", "Công nghệ", "ABSA"],
    content: `
      <h2>Cảm nhận độ mượt khi cuộn trang</h2>
      <p>Tần số quét cao giúp hiệu ứng chuyển cảnh mượt mà rõ rệt, đặc biệt là khi đọc báo, lướt mạng xã hội và chơi game FPS cao.</p>
    `,
  },
  {
    id: "post-11",
    slug: "danh-gia-oppo-find-x7-ultra-ong-kinh-periscope-kep",
    title: "Đánh giá OPPO Find X7 Ultra: Hệ thống camera tele tiềm vọng kép đầu tiên",
    excerpt: "Trải nghiệm khả năng zoom quang 3x và 6x chất lượng cao. Khía cạnh chụp chân dung và màu sắc Hasselblad đạt điểm ABSA ấn tượng 4.8 sao.",
    category: "Đánh giá chi tiết",
    categorySlug: "danh-gia",
    coverImage: "/images/blog/oppo-find-x7.webp",
    author: {
      name: "Nguyễn Minh Hoàng",
      role: "Biên tập viên công nghệ",
    },
    publishedAt: "2026-10-15T10:15:00Z",
    readTimeMinutes: 6,
    isFeatured: false,
    isWeeklyMostRead: false,
    tags: ["OPPO Find X7", "Hasselblad", "Camera"],
    content: `
      <h2>Đột phá về khả năng zoom</h2>
      <p>Việc trang bị 2 cảm biến tele tiềm vọng riêng biệt giúp máy duy trì độ chi tiết xuất sắc ở mọi dải tiêu cự từ 65mm đến 135mm.</p>
    `,
  },
  {
    id: "post-12",
    slug: "so-sanh-iphone-15-pro-va-iphone-16-pro",
    title: "So sánh iPhone 15 Pro vs iPhone 16 Pro: Có đáng để người dùng nâng cấp?",
    excerpt: "Đối chiếu chi tiết nâng cấp viền màn hình mỏng hơn, nút chụp Camera Control mới và thời lượng pin thực tế giữa hai thế hệ Pro của Apple.",
    category: "So sánh máy",
    categorySlug: "so-sanh",
    coverImage: "/images/blog/ip15p-vs-ip16p.webp",
    author: {
      name: "Lê Quốc Bảo",
      role: "Reviewer thiết bị di động",
    },
    publishedAt: "2026-10-10T08:45:00Z",
    readTimeMinutes: 5,
    isFeatured: false,
    isWeeklyMostRead: false,
    tags: ["iPhone 15 Pro", "iPhone 16 Pro", "Nâng cấp"],
    content: `
      <h2>Đánh giá từ người dùng chuyển đổi</h2>
      <p>Nếu bạn đang dùng iPhone 15 Pro, nâng cấp lên 16 Pro mang lại cảm giác màn hình lớn hơn nhẹ và viền mỏng hơn, nhưng hiệu năng cơ bản không quá khác biệt.</p>
    `,
  },
];
