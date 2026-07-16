import { PrismaClient, type Locale } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

/** Cây danh mục phản chiếu cách arc.io phân loại hệ sinh thái. */
const categoryTree = [
  {
    vi: { name: "Dịch vụ tài chính", slug: "dich-vu-tai-chinh", description: "Ngân hàng, cho vay, lưu ký và lợi suất trên Arc." },
    en: { name: "Financial Services", slug: "financial-services", description: "Banking, lending, custody and yield on Arc." },
    children: [
      { vi: { name: "Ngân hàng", slug: "ngan-hang" }, en: { name: "Banks", slug: "banks" } },
      { vi: { name: "Vay & cho vay", slug: "vay-cho-vay" }, en: { name: "Borrow/Lend", slug: "borrow-lend" } },
      { vi: { name: "Lưu ký", slug: "luu-ky" }, en: { name: "Custodians", slug: "custodians" } },
      { vi: { name: "Lợi suất", slug: "loi-suat" }, en: { name: "Yield", slug: "yield" } },
    ],
  },
  {
    vi: { name: "Thanh toán", slug: "thanh-toan", description: "Doanh nghiệp, fintech và các đơn vị xử lý thanh toán." },
    en: { name: "Payments", slug: "payments", description: "Enterprises, fintechs and payment service providers." },
    children: [
      { vi: { name: "Doanh nghiệp", slug: "doanh-nghiep" }, en: { name: "Enterprises", slug: "enterprises" } },
      { vi: { name: "Fintech", slug: "fintech" }, en: { name: "Fintechs", slug: "fintechs" } },
      { vi: { name: "Đơn vị xử lý thanh toán", slug: "don-vi-xu-ly-thanh-toan" }, en: { name: "PSPs", slug: "psps" } },
    ],
  },
  {
    vi: { name: "Giao dịch", slug: "giao-dich", description: "Sàn tập trung, sàn phi tập trung và nhà tạo lập thị trường." },
    en: { name: "Trading", slug: "trading", description: "Centralised exchanges, DEXs and market makers." },
    children: [
      { vi: { name: "Sàn tập trung", slug: "san-tap-trung" }, en: { name: "CEXs", slug: "cexs" } },
      { vi: { name: "Sàn phi tập trung", slug: "san-phi-tap-trung" }, en: { name: "DEXs", slug: "dexs" } },
      { vi: { name: "Nhà tạo lập thị trường", slug: "nha-tao-lap-thi-truong" }, en: { name: "Market Makers", slug: "market-makers" } },
    ],
  },
];

const tagList = [
  { vi: { name: "Arc Chain", slug: "arc-chain" }, en: { name: "Arc Chain", slug: "arc-chain-en" } },
  { vi: { name: "Stablecoin", slug: "stablecoin" }, en: { name: "Stablecoins", slug: "stablecoins" } },
  { vi: { name: "Cơ bản", slug: "co-ban" }, en: { name: "Basics", slug: "basics" } },
  { vi: { name: "Testnet", slug: "testnet" }, en: { name: "Testnet", slug: "testnet-en" } },
  { vi: { name: "Nhà phát triển", slug: "nha-phat-trien" }, en: { name: "Developers", slug: "developers" } },
];

function html(paragraphs: string[]) {
  return paragraphs.join("\n");
}

async function main() {
  console.log("Đang seed dữ liệu…");

  // 1. Admin
  const email = process.env.ADMIN_EMAIL ?? "admin@arcnews.dev";
  const password = process.env.ADMIN_PASSWORD ?? "changeme123";
  const admin = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name: process.env.ADMIN_NAME ?? "ARC News",
      passwordHash: await bcrypt.hash(password, 12),
    },
  });
  console.log(`  admin: ${admin.email}`);

  // 2. Danh mục
  const childIds: Record<string, string> = {};
  for (const [i, root] of categoryTree.entries()) {
    const existing = await prisma.categoryTranslation.findUnique({
      where: { locale_slug: { locale: "VI", slug: root.vi.slug } },
    });
    const parent =
      existing?.categoryId
        ? { id: existing.categoryId }
        : await prisma.category.create({
            data: {
              sortOrder: i,
              translations: {
                create: [
                  { locale: "VI" as Locale, ...root.vi },
                  { locale: "EN" as Locale, ...root.en },
                ],
              },
            },
          });

    for (const [j, child] of root.children.entries()) {
      const found = await prisma.categoryTranslation.findUnique({
        where: { locale_slug: { locale: "VI", slug: child.vi.slug } },
      });
      const created =
        found?.categoryId
          ? { id: found.categoryId }
          : await prisma.category.create({
              data: {
                parentId: parent.id,
                sortOrder: j,
                translations: {
                  create: [
                    { locale: "VI" as Locale, ...child.vi },
                    { locale: "EN" as Locale, ...child.en },
                  ],
                },
              },
            });
      childIds[child.en.slug] = created.id;
    }
  }
  console.log(`  danh mục: ${Object.keys(childIds).length} mục con`);

  // 3. Thẻ
  const tagIds: Record<string, string> = {};
  for (const t of tagList) {
    const found = await prisma.tagTranslation.findUnique({
      where: { locale_slug: { locale: "VI", slug: t.vi.slug } },
    });
    const tag =
      found?.tagId
        ? { id: found.tagId }
        : await prisma.tag.create({
            data: {
              translations: {
                create: [
                  { locale: "VI" as Locale, ...t.vi },
                  { locale: "EN" as Locale, ...t.en },
                ],
              },
            },
          });
    tagIds[t.vi.slug] = tag.id;
  }
  console.log(`  thẻ: ${Object.keys(tagIds).length}`);

  // 4. Dự án mẫu
  const projects = [
    {
      categoryId: childIds["banks"],
      website: "https://www.circle.com",
      vi: { name: "Circle", slug: "circle", tagline: "Đơn vị phát hành USDC và là bên xây dựng mạng Arc." },
      en: { name: "Circle", slug: "circle-en", tagline: "Issuer of USDC and the team building the Arc network." },
    },
    {
      categoryId: childIds["borrow-lend"],
      website: "https://morpho.org",
      vi: { name: "Morpho", slug: "morpho", tagline: "Mạng tín dụng mở kết nối người cho vay và người vay." },
      en: { name: "Morpho", slug: "morpho-en", tagline: "An open credit network matching lenders with borrowers." },
    },
    {
      categoryId: childIds["custodians"],
      website: "https://www.fireblocks.com",
      vi: { name: "Fireblocks", slug: "fireblocks", tagline: "Hạ tầng lưu ký tài sản số cho tổ chức." },
      en: { name: "Fireblocks", slug: "fireblocks-en", tagline: "Institutional custody infrastructure for digital assets." },
    },
    {
      categoryId: childIds["cexs"],
      website: "https://www.kraken.com",
      vi: { name: "Kraken", slug: "kraken", tagline: "Sàn giao dịch tài sản số lâu đời." },
      en: { name: "Kraken", slug: "kraken-en", tagline: "A long-established digital asset exchange." },
    },
    {
      categoryId: childIds["market-makers"],
      website: "https://keyrock.com",
      vi: { name: "Keyrock", slug: "keyrock", tagline: "Nhà tạo lập thị trường cung cấp thanh khoản cho tài sản số." },
      en: { name: "Keyrock", slug: "keyrock-en", tagline: "A market maker providing liquidity for digital assets." },
    },
    {
      categoryId: childIds["fintechs"],
      website: "https://metamask.io",
      vi: { name: "MetaMask", slug: "metamask", tagline: "Ví tự lưu ký phổ biến trong hệ EVM." },
      en: { name: "MetaMask", slug: "metamask-en", tagline: "A widely used self-custody wallet across EVM chains." },
    },
    {
      categoryId: childIds["enterprises"],
      website: "https://layerzero.network",
      vi: { name: "LayerZero", slug: "layerzero", tagline: "Hạ tầng nhắn tin liên chuỗi." },
      en: { name: "LayerZero", slug: "layerzero-en", tagline: "Cross-chain messaging infrastructure." },
    },
  ];

  const projectIds: Record<string, string> = {};
  for (const [i, p] of projects.entries()) {
    if (!p.categoryId) continue;
    const found = await prisma.projectTranslation.findUnique({
      where: { locale_slug: { locale: "VI", slug: p.vi.slug } },
    });
    const created =
      found?.projectId
        ? { id: found.projectId }
        : await prisma.project.create({
            data: {
              categoryId: p.categoryId,
              websiteUrl: p.website,
              sortOrder: i,
              isFeatured: i < 2,
              lastVerifiedAt: new Date(),
              translations: {
                create: [
                  { locale: "VI" as Locale, ...p.vi, contentHtml: "" },
                  { locale: "EN" as Locale, ...p.en, contentHtml: "" },
                ],
              },
            },
          });
    projectIds[p.vi.slug] = created.id;
  }
  console.log(`  dự án: ${Object.keys(projectIds).length}`);

  // 5. Bài viết mẫu song ngữ
  const articles = [
    {
      categoryId: childIds["banks"],
      tags: ["arc-chain", "co-ban"],
      projects: ["circle"],
      featured: true,
      vi: {
        slug: "arc-la-gi",
        title: "Arc là gì: Layer-1 dành riêng cho tài chính stablecoin",
        excerpt:
          "Arc là blockchain Layer-1 do Circle xây dựng, dùng USDC làm phí gas và hoàn tất giao dịch dưới một giây. Đây là những gì bạn cần biết trước khi mainnet ra mắt.",
        body: html([
          "<p>Phần lớn blockchain hiện nay được thiết kế cho mục đích tổng quát: chạy được mọi thứ, nhưng không tối ưu cho thứ gì. Arc đi hướng ngược lại. Nó được xây dựng cho một việc duy nhất — chuyển tiền bằng stablecoin — và mọi lựa chọn kỹ thuật đều phục vụ mục tiêu đó.</p>",
          "<h2>Phí gas trả bằng USDC</h2>",
          "<p>Trên hầu hết các chuỗi, bạn phải giữ một đồng token biến động chỉ để trả phí. Doanh nghiệp ghét điều này: chi phí giao dịch của họ dao động theo giá một tài sản mà họ không muốn nắm giữ. Arc dùng USDC làm token gas, nên chi phí ổn định và có thể dự báo được.</p>",
          "<h2>Finality dưới một giây</h2>",
          "<p>Arc tách tầng đồng thuận khỏi tầng thực thi. Đồng thuận chạy trên Malachite BFT, thực thi chạy trên Reth — một client Ethereum viết bằng Rust. Kết quả là giao dịch hoàn tất trong chưa tới một giây, và không có nguy cơ chuỗi bị tổ chức lại.</p>",
          "<h2>Tương thích EVM đầy đủ</h2>",
          "<p>Vì tầng thực thi là EVM tiêu chuẩn, hợp đồng Solidity có sẵn chạy được mà không cần sửa. Hardhat, Foundry, Viem — bộ công cụ quen thuộc vẫn dùng được.</p>",
          "<h2>Trạng thái hiện tại</h2>",
          "<p>Arc đang ở giai đoạn public testnet. Mainnet chưa ra mắt. Nếu bạn đọc thấy ở đâu đó rằng Arc đã chạy thật, hãy kiểm tra lại nguồn.</p>",
        ]),
      },
      en: {
        slug: "what-is-arc",
        title: "What Arc is: a Layer-1 built only for stablecoin finance",
        excerpt:
          "Arc is Circle's Layer-1 blockchain. It uses USDC for gas and settles in under a second. Here's what to understand before mainnet.",
        body: html([
          "<p>Most blockchains are general-purpose: they run anything, and are optimised for nothing. Arc goes the other way. It was built for one job — moving stablecoins — and every engineering decision follows from that.</p>",
          "<h2>Gas paid in USDC</h2>",
          "<p>On most chains you must hold a volatile token just to pay fees. Businesses hate this: their transaction costs swing with the price of an asset they never wanted. Arc uses USDC as its gas token, so costs stay flat and forecastable.</p>",
          "<h2>Sub-second finality</h2>",
          "<p>Arc separates consensus from execution. Consensus runs on Malachite BFT; execution runs on Reth, a Rust Ethereum client. Transactions finalise in well under a second, with no chain reorganisation risk.</p>",
          "<h2>Full EVM compatibility</h2>",
          "<p>Because the execution layer is a standard EVM, existing Solidity contracts deploy unchanged. Hardhat, Foundry, Viem — the usual toolchain still applies.</p>",
          "<h2>Where things stand</h2>",
          "<p>Arc is in public testnet. Mainnet has not launched. If you read somewhere that Arc is live in production, check the source again.</p>",
        ]),
      },
    },
    {
      categoryId: childIds["developers"] ?? childIds["fintechs"],
      tags: ["nha-phat-trien", "testnet"],
      projects: ["metamask"],
      featured: false,
      vi: {
        slug: "bat-dau-voi-arc-testnet",
        title: "Bắt đầu với Arc testnet trong 15 phút",
        excerpt: "Kết nối ví, lấy USDC testnet, deploy hợp đồng Solidity đầu tiên lên Arc. Không cần biết gì ngoài Solidity cơ bản.",
        body: html([
          "<p>Nếu bạn đã từng deploy lên Ethereum, bạn đã biết 90% những gì cần cho Arc. Phần còn lại là vài chi tiết cấu hình.</p>",
          "<h2>Thêm mạng vào ví</h2>",
          "<p>Arc dùng RPC endpoint riêng cho testnet. Thông tin chi tiết nằm trong tài liệu chính thức tại docs.arc.io — đừng lấy RPC từ nguồn không rõ ràng, đó là cách phổ biến nhất để mất tiền.</p>",
          "<h2>Lấy USDC testnet</h2>",
          "<p>Vì gas trả bằng USDC, bạn cần USDC testnet trước khi làm bất cứ việc gì. Faucet chính thức được liệt kê trong tài liệu.</p>",
          "<h2>Deploy hợp đồng</h2>",
          "<p>Cấu hình Foundry hoặc Hardhat trỏ tới RPC của Arc, rồi deploy như bình thường. Không cần sửa hợp đồng.</p>",
        ]),
      },
      en: {
        slug: "getting-started-arc-testnet",
        title: "Get onto Arc testnet in 15 minutes",
        excerpt: "Connect a wallet, get testnet USDC, deploy your first Solidity contract to Arc. Basic Solidity is all you need.",
        body: html([
          "<p>If you have ever deployed to Ethereum, you already know 90% of what Arc requires. The rest is configuration.</p>",
          "<h2>Add the network to your wallet</h2>",
          "<p>Arc runs a dedicated testnet RPC endpoint. Get the details from the official docs at docs.arc.io — never take an RPC URL from an unverified source. That is the most common way people lose funds.</p>",
          "<h2>Get testnet USDC</h2>",
          "<p>Because gas is paid in USDC, you need testnet USDC before doing anything else. The official faucet is listed in the docs.</p>",
          "<h2>Deploy a contract</h2>",
          "<p>Point Foundry or Hardhat at the Arc RPC and deploy as usual. No contract changes needed.</p>",
        ]),
      },
    },
    {
      categoryId: childIds["market-makers"],
      tags: ["stablecoin", "arc-chain"],
      projects: ["keyrock", "morpho"],
      featured: true,
      vi: {
        slug: "vi-sao-to-chuc-quan-tam-den-arc",
        title: "Vì sao các tổ chức tài chính lại để mắt tới Arc",
        excerpt: "Ngân hàng và nhà tạo lập thị trường không quan tâm tới phi tập trung. Họ quan tâm tới tính dự báo được. Arc bán đúng thứ đó.",
        body: html([
          "<p>Danh sách đối tác trong hệ sinh thái Arc trông không giống một chuỗi crypto thông thường. Có ngân hàng lớn, có công ty lưu ký cấp tổ chức, có nhà tạo lập thị trường. Lý do không nằm ở công nghệ, mà ở mô hình vận hành.</p>",
          "<h2>Validator có danh tính</h2>",
          "<p>Arc dùng tập validator được cấp phép — mỗi bên vận hành đều được định danh và chịu trách nhiệm pháp lý. Với một quỹ đầu tư, đây là điều kiện tiên quyết, không phải nhược điểm.</p>",
          "<h2>Chi phí ổn định</h2>",
          "<p>Một bộ phận treasury không thể lập ngân sách cho khoản phí biến động 300% trong một tuần. Phí tính bằng USDC giải quyết vấn đề này.</p>",
          "<h2>Rủi ro cần cân nhắc</h2>",
          "<p>Mô hình cấp phép cũng có mặt trái: mạng lưới phụ thuộc vào một nhóm nhỏ bên vận hành, và vào Circle. Đó là đánh đổi có thật, không nên bỏ qua khi đánh giá.</p>",
        ]),
      },
      en: {
        slug: "why-institutions-watch-arc",
        title: "Why institutions are watching Arc",
        excerpt: "Banks and market makers don't care about decentralisation. They care about predictability. That is what Arc sells.",
        body: html([
          "<p>The partner list around Arc does not look like a typical crypto chain. Large banks, institutional custodians, market makers. The reason is not the technology — it is the operating model.</p>",
          "<h2>Validators with identities</h2>",
          "<p>Arc runs a permissioned validator set: every operator is known and legally accountable. For a regulated fund, that is a precondition, not a flaw.</p>",
          "<h2>Costs you can budget</h2>",
          "<p>A treasury desk cannot budget for a fee that swings 300% in a week. Denominating fees in USDC removes that problem.</p>",
          "<h2>The trade-off</h2>",
          "<p>The permissioned model cuts both ways: the network depends on a small set of operators, and on Circle. That is a real trade-off and belongs in any honest assessment.</p>",
        ]),
      },
    },
  ];

  let count = 0;
  for (const [i, a] of articles.entries()) {
    if (!a.categoryId) continue;
    const exists = await prisma.articleTranslation.findUnique({
      where: { locale_slug: { locale: "VI", slug: a.vi.slug } },
    });
    if (exists) continue;

    await prisma.article.create({
      data: {
        authorId: admin.id,
        categoryId: a.categoryId,
        status: "PUBLISHED",
        isFeatured: a.featured,
        publishedAt: new Date(Date.now() - (i + 1) * 36 * 60 * 60 * 1000),
        translations: {
          create: [
            {
              locale: "VI",
              slug: a.vi.slug,
              title: a.vi.title,
              excerpt: a.vi.excerpt,
              contentJson: {},
              contentHtml: a.vi.body,
              readingTime: Math.max(1, Math.ceil(a.vi.body.split(/\s+/).length / 200)),
            },
            {
              locale: "EN",
              slug: a.en.slug,
              title: a.en.title,
              excerpt: a.en.excerpt,
              contentJson: {},
              contentHtml: a.en.body,
              readingTime: Math.max(1, Math.ceil(a.en.body.split(/\s+/).length / 230)),
            },
          ],
        },
        tags: { create: a.tags.map((t) => ({ tagId: tagIds[t] })).filter((t) => !!t.tagId) },
        projects: { create: a.projects.map((p) => ({ projectId: projectIds[p] })).filter((p) => !!p.projectId) },
      },
    });
    count++;
  }
  console.log(`  bài viết: ${count}`);

  // 6. Dòng thời gian
  const events = [
    {
      date: "2025-08-12",
      importance: "MILESTONE" as const,
      vi: { title: "Circle công bố Arc", description: "Circle giới thiệu Arc như một Layer-1 dành cho tài chính stablecoin." },
      en: { title: "Circle announces Arc", description: "Circle introduces Arc as a Layer-1 for stablecoin finance." },
    },
    {
      date: "2025-10-28",
      importance: "MAJOR" as const,
      vi: { title: "Public testnet mở cửa", description: "Nhà phát triển bắt đầu deploy hợp đồng lên Arc testnet." },
      en: { title: "Public testnet opens", description: "Developers begin deploying contracts to the Arc testnet." },
    },
    {
      date: "2026-05-05",
      importance: "MILESTONE" as const,
      vi: { title: "Whitepaper token ARC", description: "Circle công bố thiết kế token ARC: staking, quản trị và phí." },
      en: { title: "ARC token whitepaper", description: "Circle publishes the ARC token design: staking, governance and fees." },
      projectSlug: "circle",
    },
  ];

  for (const e of events) {
    const exists = await prisma.timelineEventTranslation.findFirst({ where: { title: e.vi.title, locale: "VI" } });
    if (exists) continue;
    await prisma.timelineEvent.create({
      data: {
        happenedAt: new Date(e.date),
        importance: e.importance,
        projectId: e.projectSlug ? projectIds[e.projectSlug] : null,
        translations: {
          create: [
            { locale: "VI", title: e.vi.title, description: e.vi.description },
            { locale: "EN", title: e.en.title, description: e.en.description },
          ],
        },
      },
    });
  }
  console.log(`  sự kiện: ${events.length}`);
  console.log("Seed xong.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
