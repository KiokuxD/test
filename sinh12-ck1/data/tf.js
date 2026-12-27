window.SINH_TF = [
  // ==================== CHỦ ĐỀ 1: tf_dna (Bài 1–3, 6) — 9 câu ====================
  {
    id: "tf_dna_01",
    topic: "tf_dna",
    lesson: "Bài 1",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Một phân tử DNA mạch kép có 2 400 nucleotide, trong đó adenine chiếm 20% tổng số nucleotide. Xét các nhận định sau:",
    items: [
      {
        label: "a",
        text: "Adenine liên kết bổ sung với thymine trong phân tử DNA.",
        level: "B",
        answer: true,
        explanation: "Theo nguyên tắc bổ sung trong DNA mạch kép: A liên kết với T bằng 2 liên kết hydrogen (A–T), G liên kết với C bằng 3 liên kết hydrogen (G–C)."
      },
      {
        label: "b",
        text: "Số nucleotide loại guanine của phân tử DNA là 720.",
        level: "H",
        answer: true,
        explanation: "Ta có %A = %T = 20% ⇒ %G = %C = 50% − 20% = 30%. Vậy G = 0,30 × 2 400 = 720 nucleotide."
      },
      {
        label: "c",
        text: "Chiều dài của phân tử DNA là 816 nm.",
        level: "H",
        answer: false,
        explanation: "Chiều dài L = (N / 2) × 3,4 Å = 1 200 × 3,4 = 4 080 Å = 408 nm (không phải 816 nm)."
      },
      {
        label: "d",
        text: "Nếu phân tử DNA trên nhân đôi 3 lần thì cả 8 phân tử DNA con đều chứa một mạch của phân tử DNA ban đầu.",
        level: "VD",
        answer: false,
        explanation: "Theo nguyên tắc bán bảo toàn, chỉ có đúng 2 trong số 2³ = 8 phân tử DNA con chứa 1 mạch của phân tử DNA ban đầu; 6 phân tử còn lại hoàn toàn mới."
      }
    ]
  },
  {
    id: "tf_dna_02",
    topic: "tf_dna",
    lesson: "Bài 1",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Một đoạn phân tử DNA mạch kép có chiều dài 510 nm và tổng số 3 900 liên kết hydrogen. Xét các nhận định sau:",
    items: [
      {
        label: "a",
        text: "Hai mạch polynucleotide của DNA liên kết với nhau bằng liên kết hydrogen theo nguyên tắc bổ sung A–T và G–C.",
        level: "B",
        answer: true,
        explanation: "Liên kết hydrogen giữa các base nitơ đối diện (A–T, G–C) giữ hai mạch polynucleotide của DNA xoắn kép với nhau."
      },
      {
        label: "b",
        text: "Tổng số nucleotide của đoạn phân tử DNA nói trên là 3 000.",
        level: "H",
        answer: true,
        explanation: "Đổi 510 nm = 5 100 Å. Tổng số nucleotide N = (2 × L) / 3,4 = (2 × 5 100) / 3,4 = 3 000 nucleotide."
      },
      {
        label: "c",
        text: "Số nucleotide loại adenine của đoạn DNA là 900.",
        level: "H",
        answer: false,
        explanation: "Ta có hệ: 2A + 2G = 3 000 và 2A + 3G = 3 900 ⇒ G = C = 900 và A = T = 600 nucleotide (không phải 900)."
      },
      {
        label: "d",
        text: "Khi đoạn DNA này nhân đôi liên tiếp 2 lần, môi trường nội bào cần cung cấp 2 700 nucleotide loại guanine.",
        level: "VD",
        answer: true,
        explanation: "Số nucleotide loại G môi trường cung cấp = G × (2² − 1) = 900 × 3 = 2 700 nucleotide."
      }
    ]
  },
  {
    id: "tf_dna_03",
    topic: "tf_dna",
    lesson: "Bài 1",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Xét một đoạn DNA mạch kép gồm hai mạch chạy ngược chiều nhau (5' → 3' và 3' → 5'). Trên mạch 1 có số lượng từng loại nucleotide lần lượt là A₁ = 150, T₁ = 250, G₁ = 300, C₁ = 200. Các nhận định sau đây đúng hay sai?",
    items: [
      {
        label: "a",
        text: "Trong mỗi mạch đơn DNA, các nucleotide kế tiếp liên kết với nhau bằng liên kết phosphodiester bền vững tạo nên khung đường – phosphate.",
        level: "B",
        answer: true,
        explanation: "Liên kết phosphodiester là liên kết cộng hóa trị bền vững nối nhóm phosphate của nucleotide sau với đường deoxyribose của nucleotide trước trên cùng một mạch."
      },
      {
        label: "b",
        text: "Đoạn DNA mạch kép này có tổng số 1 800 nucleotide và 400 nucleotide loại thymine.",
        level: "H",
        answer: true,
        explanation: "Tổng 1 mạch = 150 + 250 + 300 + 200 = 900 ⇒ N = 2 × 900 = 1 800. Theo NTBS: A = T = A₁ + T₁ = 150 + 250 = 400."
      },
      {
        label: "c",
        text: "Tổng số liên kết hydrogen của đoạn DNA này là 2 200.",
        level: "H",
        answer: false,
        explanation: "G = C = G₁ + C₁ = 300 + 200 = 500. Số liên kết hydrogen H = 2A + 3G = 2 × 400 + 3 × 500 = 800 + 1 500 = 2 300 (không phải 2 200)."
      },
      {
        label: "d",
        text: "Số liên kết phosphodiester nối giữa các nucleotide trên cả hai mạch của đoạn DNA là 1 798.",
        level: "VD",
        answer: true,
        explanation: "Mỗi mạch có 900 nucleotide nên có 900 − 1 = 899 liên kết phosphodiester giữa các nucleotide. Cả 2 mạch có 2 × 899 = 1 798 (hoặc N − 2 = 1 798)."
      }
    ]
  },
  {
    id: "tf_dna_04",
    topic: "tf_dna",
    lesson: "Bài 1",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Một đoạn phân tử DNA mạch kép có 150 chu kì xoắn, trong đó adenine chiếm 30% tổng số nucleotide. Xét các nhận định sau:",
    items: [
      {
        label: "a",
        text: "DNA có chức năng lưu giữ, bảo quản và truyền đạt thông tin di truyền qua các thế hệ tế bào và cơ thể.",
        level: "B",
        answer: true,
        explanation: "Đây là chức năng sinh học cơ bản của phân tử DNA nhờ cấu trúc bền vững và cơ chế nhân đôi theo nguyên tắc bổ sung, bán bảo toàn."
      },
      {
        label: "b",
        text: "Tổng số nucleotide của đoạn DNA là 3 000 và tỉ lệ (A + T)/(G + C) bằng 1,5.",
        level: "H",
        answer: true,
        explanation: "N = 20 × C = 20 × 150 = 3 000. Do %A = %T = 30% ⇒ %G = %C = 20%. Tỉ lệ (A + T)/(G + C) = 60% / 40% = 1,5."
      },
      {
        label: "c",
        text: "Số liên kết hydrogen của đoạn DNA nói trên là 3 900.",
        level: "H",
        answer: false,
        explanation: "A = T = 0,30 × 3 000 = 900; G = C = 0,20 × 3 000 = 600. Số liên kết hydrogen H = 2 × 900 + 3 × 600 = 3 600 (không phải 3 900)."
      },
      {
        label: "d",
        text: "Nếu một phân tử DNA khác có cùng chiều dài nhưng tỉ lệ (A + T)/(G + C) nhỏ hơn đoạn DNA trên thì nhiệt độ nóng chảy của nó sẽ thấp hơn.",
        level: "VD",
        answer: false,
        explanation: "Tỉ lệ (A + T)/(G + C) nhỏ hơn nghĩa là hàm lượng cặp G–C cao hơn. Vì G–C có 3 liên kết hydrogen (A–T chỉ có 2) nên cấu trúc bền hơn và nhiệt độ nóng chảy cao hơn."
      }
    ]
  },
  {
    id: "tf_dna_05",
    topic: "tf_dna",
    lesson: "Bài 1",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Một gene mạch kép có chiều dài 408 nm, hiệu số giữa tỉ lệ phần trăm nucleotide loại guanine với loại adenine bằng 10% tổng số nucleotide. Xét các nhận định sau:",
    items: [
      {
        label: "a",
        text: "Liên kết hydrogen là liên kết yếu, giúp hai mạch DNA dễ dàng tách nhau ra trong quá trình nhân đôi và phiên mã.",
        level: "B",
        answer: true,
        explanation: "Tuy số lượng lớn giúp cấu trúc DNA ổn định, nhưng từng liên kết hydrogen khá yếu nên dễ bị cắt đứt bởi enzyme (như helicase) khi DNA cần mở xoắn."
      },
      {
        label: "b",
        text: "Gene có 480 nucleotide loại A và 720 nucleotide loại G.",
        level: "H",
        answer: true,
        explanation: "N = (2 × 4 080) / 3,4 = 2 400. Ta có %G + %A = 50% và %G − %A = 10% ⇒ %G = 30%, %A = 20%. Vậy A = 480 và G = 720."
      },
      {
        label: "c",
        text: "Tổng số liên kết hydrogen của gene là 3 120.",
        level: "H",
        answer: true,
        explanation: "H = 2A + 3G = 2 × 480 + 3 × 720 = 960 + 2 160 = 3 120 liên kết hydrogen."
      },
      {
        label: "d",
        text: "Khi gene này nhân đôi liên tiếp 4 lần sẽ tạo ra 16 phân tử DNA con, trong đó có 12 phân tử được tổng hợp hoàn toàn từ nguyên liệu của môi trường.",
        level: "VD",
        answer: false,
        explanation: "Sau 4 lần nhân đôi tạo 2⁴ = 16 phân tử DNA con. Có 2 phân tử chứa 1 mạch cũ, nên số phân tử hoàn toàn mới là 16 − 2 = 14 (không phải 12)."
      }
    ]
  },
  {
    id: "tf_dna_06",
    topic: "tf_dna",
    lesson: "Bài 2",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Trong thí nghiệm kinh điển của Meselson và Stahl (1958), vi khuẩn E. coli mang hoàn toàn DNA chứa đồng vị nặng ¹⁵N được chuyển sang nuôi cấy trong môi trường chỉ chứa đồng vị nhẹ ¹⁴N. Giả sử ban đầu có 3 phân tử DNA chỉ chứa ¹⁵N đều tiến hành nhân đôi liên tiếp 4 lần trong môi trường ¹⁴N. Xét các nhận định sau:",
    items: [
      {
        label: "a",
        text: "Theo nguyên tắc bán bảo toàn, mỗi phân tử DNA con tạo ra gồm một mạch của phân tử DNA mẹ ban đầu và một mạch mới tổng hợp từ môi trường.",
        level: "B",
        answer: true,
        explanation: "Bán bảo toàn nghĩa là giữ lại một nửa (một mạch) của DNA mẹ và tổng hợp một mạch mới bổ sung với mạch đó."
      },
      {
        label: "b",
        text: "Sau thế hệ nhân đôi thứ nhất (1 lần nhân đôi), trong ống nghiệm ly tâm sẽ thu được 2 băng DNA riêng biệt là băng nặng (¹⁵N/¹⁵N) và băng nhẹ (¹⁴N/¹⁴N).",
        level: "H",
        answer: false,
        explanation: "Sau 1 lần nhân đôi, 100% DNA con đều là dạng lai (¹⁵N/¹⁴N) nên chỉ tạo ra 1 băng trung gian duy nhất; kết quả này bác bỏ giả thuyết tái bản bảo toàn."
      },
      {
        label: "c",
        text: "Sau 4 lần nhân đôi, tổng số phân tử DNA con tạo thành là 48, trong đó có đúng 6 phân tử DNA lai (¹⁵N/¹⁴N).",
        level: "H",
        answer: true,
        explanation: "Tổng số DNA con = 3 × 2⁴ = 48. Mỗi phân tử DNA ban đầu có 2 mạch ¹⁵N nên luôn tạo ra 2 phân tử lai; với 3 DNA ban đầu có 3 × 2 = 6 phân tử lai."
      },
      {
        label: "d",
        text: "Trong 48 phân tử DNA con nói trên, số phân tử DNA chỉ chứa ¹⁴N (¹⁴N/¹⁴N) là 45 và số phân tử chỉ chứa ¹⁵N là 0.",
        level: "VD",
        answer: false,
        explanation: "Số phân tử DNA chỉ chứa ¹⁴N là 48 − 6 = 42 phân tử (không phải 45). Số phân tử chỉ chứa ¹⁵N đúng là 0 vì từ lần nhân đôi đầu tiên không còn phân tử ¹⁵N/¹⁵N."
      }
    ]
  },
  {
    id: "tf_dna_07",
    topic: "tf_dna",
    lesson: "Bài 1",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Phân tích thành phần tỉ lệ phần trăm (%) các loại nucleotide trong vật chất di truyền của 4 chủng virus (I, II, III, IV) thu được bảng số liệu sau:\n• Chủng I: A = 20%, T = 20%, G = 30%, C = 30%.\n• Chủng II: A = 24%, T = 30%, G = 26%, C = 20%.\n• Chủng III: A = 25%, U = 25%, G = 25%, C = 25%.\n• Chủng IV: A = 18%, U = 32%, G = 22%, C = 28%.\nXét các nhận định sau:",
    items: [
      {
        label: "a",
        text: "Phân tử DNA được cấu tạo từ 4 loại đơn phân A, T, G, C; còn phân tử RNA được cấu tạo từ 4 loại đơn phân A, U, G, C.",
        level: "B",
        answer: true,
        explanation: "Sự có mặt của thymine (T) giúp nhận diện DNA, còn sự có mặt của uracil (U) giúp nhận diện RNA."
      },
      {
        label: "b",
        text: "Vật chất di truyền của chủng I là DNA mạch kép, còn chủng II là DNA mạch đơn.",
        level: "H",
        answer: true,
        explanation: "Chủng I có T và tuân theo NTBS (A = T = 20%, G = C = 30%) ⇒ DNA mạch kép. Chủng II có T nhưng A ≠ T và G ≠ C ⇒ DNA mạch đơn."
      },
      {
        label: "c",
        text: "Chủng III chắc chắn có vật chất di truyền là RNA mạch đơn vì cả 4 loại nucleotide đều chiếm tỉ lệ bằng nhau.",
        level: "H",
        answer: false,
        explanation: "Chủng III có U và A = U = 25%, G = C = 25%, phù hợp với nguyên tắc bổ sung của RNA mạch kép (hoặc hiếm gặp là RNA mạch đơn tình cờ bằng nhau), nên không thể kết luận chắc chắn là RNA mạch đơn."
      },
      {
        label: "d",
        text: "Trong 4 chủng trên, chủng IV chắc chắn có vật chất di truyền là RNA mạch đơn.",
        level: "VD",
        answer: true,
        explanation: "Chủng IV chứa U nên là RNA; đồng thời A ≠ U (18% ≠ 32%) và G ≠ C (22% ≠ 28%), chứng tỏ không có hai mạch liên kết bổ sung nên chắc chắn là RNA mạch đơn."
      }
    ]
  },
  {
    id: "tf_dna_08",
    topic: "tf_dna",
    lesson: "Bài 1",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Khi tăng nhiệt độ vượt ngưỡng, hai mạch của phân tử DNA mạch kép tách rời nhau (hiện tượng biến tính DNA). Nhiệt độ tại đó 50% phân tử DNA bị biến tính gọi là nhiệt độ nóng chảy (Tₘ). Xét hai đoạn DNA mạch kép cùng có chiều dài 510 nm: đoạn DNA₁ có %A = 20%, đoạn DNA₂ có %A = 35%.",
    items: [
      {
        label: "a",
        text: "Hiện tượng biến tính DNA xảy ra khi các liên kết hydrogen giữa hai mạch polynucleotide bị phá vỡ, trong khi liên kết phosphodiester trên mỗi mạch vẫn bền vững.",
        level: "B",
        answer: true,
        explanation: "Liên kết hydrogen là liên kết yếu nên dễ bị phá vỡ bởi nhiệt độ cao; liên kết cộng hóa trị phosphodiester trên khung đường – phosphate không bị đứt khi biến tính nhiệt thông thường."
      },
      {
        label: "b",
        text: "Đoạn DNA₁ có số liên kết hydrogen nhiều hơn đoạn DNA₂ là 450 liên kết.",
        level: "H",
        answer: true,
        explanation: "N = (2 × 5 100) / 3,4 = 3 000. DNA₁: A = 600, G = 900 ⇒ H₁ = 2(600) + 3(900) = 3 900. DNA₂: A = 1 050, G = 450 ⇒ H₂ = 2(1 050) + 3(450) = 3 450. Hiệu H₁ − H₂ = 450 liên kết."
      },
      {
        label: "c",
        text: "Do có tỉ lệ cặp G–C thấp hơn nên đoạn DNA₂ có nhiệt độ nóng chảy (Tₘ) cao hơn đoạn DNA₁.",
        level: "H",
        answer: false,
        explanation: "Cặp G–C có 3 liên kết hydrogen nên bền nhiệt hơn cặp A–T (2 liên kết). DNA₂ có tỉ lệ G–C = 30% (thấp hơn 60% của DNA₁), vì vậy Tₘ của DNA₂ THẤP hơn DNA₁."
      },
      {
        label: "d",
        text: "Trong kĩ thuật PCR, đoạn mồi (primer) có hàm lượng G–C cao hơn (trong giới hạn hợp lí) sẽ giúp mồi gắn đặc hiệu vào DNA khuôn ở nhiệt độ gắn mồi cao hơn so với mồi giàu A–T.",
        level: "VD",
        answer: true,
        explanation: "Hàm lượng G–C cao làm tăng tổng số liên kết hydrogen giữa mồi và mạch khuôn, nâng nhiệt độ nóng chảy của cặp mồi – khuôn nên cần nhiệt độ gắn mồi cao hơn và tăng tính đặc hiệu."
      }
    ]
  },
  {
    id: "tf_dna_09",
    topic: "tf_dna",
    lesson: "Bài 2–3",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Ở sinh vật nhân thực, quá trình phiên mã, dịch mã và điều hòa biểu hiện gene phức tạp hơn so với sinh vật nhân sơ. Xét một gene phân mảnh ở sinh vật nhân thực; sau khi cắt bỏ toàn bộ intron và nối các exon tạo ra một phân tử mRNA trưởng thành có chiều dài 408 nm, trên đó có 1 bộ ba mở đầu (AUG) và 1 bộ ba kết thúc (UAA). Xét các nhận định sau:",
    items: [
      {
        label: "a",
        text: "Sau phiên mã ở sinh vật nhân thực, tiền mRNA (pre-mRNA) cần được cắt bỏ các đoạn intron, nối các đoạn exon, gắn mũ 7-methylguanosine ở đầu 5' và gắn đuôi poly-A ở đầu 3' để tạo mRNA trưởng thành.",
        level: "B",
        answer: true,
        explanation: "Đây là các biến đổi sau phiên mã bắt buộc ở nhân thực nhằm bảo vệ mRNA, hỗ trợ vận chuyển qua màng nhân và gắn vào ribosome."
      },
      {
        label: "b",
        text: "Vùng tăng cường (enhancer) ở sinh vật nhân thực chỉ có thể điều hòa phiên mã khi nằm ngay sát phía trước promoter của gene.",
        level: "H",
        answer: false,
        explanation: "Enhancer có thể nằm cách promoter hàng nghìn cặp base (ở phía trước, phía sau hoặc trong intron của gene) nhưng vẫn điều hòa được phiên mã nhờ sự uốn cong DNA do các yếu tố phiên mã."
      },
      {
        label: "c",
        text: "Hiện tượng methyl hóa DNA tại vùng promoter thường làm cản trở các yếu tố phiên mã và RNA polymerase bám vào promoter, qua đó ức chế sự phiên mã của gene.",
        level: "H",
        answer: true,
        explanation: "Methyl hóa các base cytosine trong đảo CpG ở vùng promoter là cơ chế điều hòa trước phiên mã phổ biến ở sinh vật nhân thực, thường dẫn đến làm bất hoạt (tắt) gene."
      },
      {
        label: "d",
        text: "Phân tử mRNA trưởng thành nói trên có 400 bộ ba (codon), mã hóa cho chuỗi polypeptide hoàn chỉnh gồm 398 amino acid (sau khi cắt bỏ amino acid mở đầu).",
        level: "VD",
        answer: true,
        explanation: "Số ribonucleotide rN = 4 080 / 3,4 = 1 200. Số codon = 1 200 / 3 = 400. Trừ 1 codon kết thúc còn 399 amino acid được dịch mã; trừ thêm 1 amino acid mở đầu còn 398 amino acid hoàn chỉnh."
      }
    ]
  },

  // ==================== CHỦ ĐỀ 2: tf_nst_dot_bien (Bài 7, 12, 14) — 9 câu ====================
  {
    id: "tf_nst_01",
    topic: "tf_nst_dot_bien",
    lesson: "Bài 12",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Xét một nhiễm sắc thể bình thường có trình tự các gene như sau: ABCDE•FGH (dấu • chỉ tâm động). Khi bị đột biến cấu trúc NST, có thể phát sinh nhiều dạng biến đổi khác nhau. Xét các nhận định sau:",
    items: [
      {
        label: "a",
        text: "Mất đoạn NST là dạng đột biến làm giảm số lượng gene trên NST và thường gây chết hoặc giảm sức sống của thể đột biến.",
        level: "B",
        answer: true,
        explanation: "Mất đoạn làm mất đi một đoạn NST chứa một hoặc nhiều gene, gây mất cân bằng hệ gene nghiêm trọng nên thường có hại."
      },
      {
        label: "b",
        text: "Nếu NST đột biến có trình tự ABCDE•FGGH thì đây là dạng lặp đoạn, có thể làm tăng cường hoặc giảm bớt mức độ biểu hiện của tính trạng.",
        level: "H",
        answer: true,
        explanation: "Đoạn chứa gene G bị lặp lại 2 lần (GG). Lặp đoạn làm tăng số lượng bản sao gene, có thể làm tăng hoặc giảm sự biểu hiện tính trạng (ví dụ gene Bar ở ruồi giấm)."
      },
      {
        label: "c",
        text: "Nếu NST đột biến có trình tự ABED•CFGH thì đây là dạng đột biến đảo đoạn không chứa tâm động.",
        level: "H",
        answer: false,
        explanation: "Đoạn CDE• bị đảo ngược thành ED•C có bao gồm tâm động (•), nên đây là dạng đột biến đảo đoạn có chứa tâm động."
      },
      {
        label: "d",
        text: "Trong thực tiễn chọn giống, người ta có thể ứng dụng mất đoạn nhỏ để loại bỏ gene có hại hoặc dùng chuyển đoạn nhỏ để chuyển gene mong muốn từ NST này sang NST khác.",
        level: "VD",
        answer: true,
        explanation: "Mất đoạn nhỏ ít ảnh hưởng sức sống nên có thể loại bỏ gene bất lợi; chuyển đoạn nhỏ có thể tạo nhóm liên kết gene mới có lợi trong chọn giống cây trồng."
      }
    ]
  },
  {
    id: "tf_nst_02",
    topic: "tf_nst_dot_bien",
    lesson: "Bài 12",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Ở người bình thường có bộ NST lưỡng bội 2n = 46. Hội chứng Down là một trong những rối loạn nhiễm sắc thể phổ biến ở người. Xét các nhận định sau:",
    items: [
      {
        label: "a",
        text: "Đột biến lệch bội là sự thay đổi số lượng nhiễm sắc thể xảy ra ở một hoặc một số cặp NST tương đồng.",
        level: "B",
        answer: true,
        explanation: "Lệch bội gồm các dạng phổ biến như thể một (2n − 1), thể ba (2n + 1), thể không (2n − 2), thể bốn (2n + 2)..."
      },
      {
        label: "b",
        text: "Người mắc hội chứng Down thuộc thể ba (2n + 1 = 47) do tế bào sinh dưỡng có 3 NST số 21.",
        level: "H",
        answer: true,
        explanation: "Thể ba ở cặp NST thường số 21 làm tổng số NST trong tế bào sinh dưỡng tăng lên thành 47 NST."
      },
      {
        label: "c",
        text: "Nguyên nhân phổ biến nhất dẫn đến hội chứng Down là do cặp NST số 21 không phân li trong quá trình nguyên phân ở tế bào sinh dưỡng của người trưởng thành.",
        level: "H",
        answer: false,
        explanation: "Nguyên nhân phổ biến nhất là do cặp NST số 21 không phân li trong giảm phân tạo giao tử (n + 1 = 24), sau đó kết hợp với giao tử bình thường (n = 23)."
      },
      {
        label: "d",
        text: "Một cặp vợ chồng đều bình thường (2n = 46); nếu người vợ giảm phân bị không phân li cặp NST số 21 ở kì sau I, kết hợp với tinh trùng bình thường của chồng có thể sinh con mắc hội chứng Down.",
        level: "VD",
        answer: true,
        explanation: "Không phân li cặp 21 ở giảm phân I tạo trứng (n + 1 = 24) và (n − 1 = 22). Trứng (n + 1) thụ tinh với tinh trùng (n = 23) tạo hợp tử 2n + 1 = 47 (hội chứng Down)."
      }
    ]
  },
  {
    id: "tf_nst_03",
    topic: "tf_nst_dot_bien",
    lesson: "Bài 12",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Ở cây dưa hấu, bộ NST lưỡng bội 2n = 22. Người ta ứng dụng đột biến đa bội cùng nguồn (tự đa bội) để tạo giống dưa hấu tam bội không hạt. Xét các nhận định sau:",
    items: [
      {
        label: "a",
        text: "Thể đa bội cùng nguồn có bộ NST là bội số lớn hơn 2 của bộ NST đơn bội (3n, 4n, 5n,...) của cùng một loài.",
        level: "B",
        answer: true,
        explanation: "Tự đa bội phát sinh trong nội bộ một loài, có thể là đa bội lẻ (3n, 5n,...) hoặc đa bội chẵn (4n, 6n,...)."
      },
      {
        label: "b",
        text: "Cây dưa hấu tam bội (3n) có 33 NST trong tế bào sinh dưỡng và thường không có hạt do quá trình giảm phân bị rối loạn.",
        level: "H",
        answer: true,
        explanation: "3n = 3 × 11 = 33 NST. Vì bộ NST lẻ nên khi giảm phân các NST không tiếp hợp và phân li đều, không tạo được giao tử bình thường ⇒ quả không hạt."
      },
      {
        label: "c",
        text: "Để tạo ra hạt giống dưa hấu tam bội (3n), người ta thường cho lai hai cây dưa hấu lưỡng bội (2n × 2n) trong điều kiện tự nhiên.",
        level: "H",
        answer: false,
        explanation: "Trong sản xuất, để tạo giống tam bội (3n) ổn định, người ta lai cây tứ bội (4n) với cây lưỡng bội (2n): giao tử 2n × giao tử n → hợp tử 3n."
      },
      {
        label: "d",
        text: "Nếu xử lí colchicine ở đỉnh sinh trưởng của cây dưa hấu lưỡng bội (2n = 22) làm ức chế hình thành thoi phân bào, tế bào đang nhân đôi NST sẽ trở thành tế bào tứ bội có 44 NST.",
        level: "VD",
        answer: true,
        explanation: "Colchicine ngăn cản sự trùng hợp tubulin tạo thoi phân bào nên NST đã nhân đôi (thành 4n chromatid) không phân li được về 2 cực, tạo ra tế bào 4n = 44 NST."
      }
    ]
  },
  {
    id: "tf_nst_04",
    topic: "tf_nst_dot_bien",
    lesson: "Bài 12",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Nhà khoa học Karpechenko đã thực hiện phép lai giữa cải bắp (2n = 18) và cải củ (2n = 18) để nghiên cứu hiện tượng đa bội khác nguồn (dị đa bội). Xét các nhận định sau:",
    items: [
      {
        label: "a",
        text: "Thể dị đa bội (song nhị bội) được hình thành nhờ cơ chế lai xa kết hợp với đa bội hóa.",
        level: "B",
        answer: true,
        explanation: "Lai xa tạo con lai F1 bất thụ mang 2 bộ NST đơn bội khác loài (nA + nB), sau đó đa bội hóa thành (2nA + 2nB) hữu thụ."
      },
      {
        label: "b",
        text: "Con lai F1 giữa cải bắp và cải củ có 18 NST (gồm 9 NST cải bắp và 9 NST cải củ) nhưng bị bất thụ.",
        level: "H",
        answer: true,
        explanation: "9 NST cải bắp không tương đồng với 9 NST cải củ nên khi giảm phân không xảy ra tiếp hợp bình thường, dẫn đến không tạo được giao tử hữu thụ."
      },
      {
        label: "c",
        text: "Thể song nhị bội hữu thụ được tạo ra từ con lai F1 trên có tổng số 18 NST trong tế bào sinh dưỡng.",
        level: "H",
        answer: false,
        explanation: "Đa bội hóa gấp đôi bộ NST của con lai F1 (nA + nB = 18) sẽ tạo ra thể song nhị bội có 2nA + 2nB = 18 + 18 = 36 NST."
      },
      {
        label: "d",
        text: "Thể song nhị bội có khả năng sinh sản hữu tính bình thường vì mỗi NST trong tế bào đều có cặp tương đồng với nó để tiếp hợp trong giảm phân.",
        level: "VD",
        answer: true,
        explanation: "Bộ NST 2nA + 2nB đảm bảo mọi NST đều tồn tại thành từng cặp tương đồng, giúp giảm phân diễn ra bình thường và tạo giao tử (nA + nB)."
      }
    ]
  },
  {
    id: "tf_nst_05",
    topic: "tf_nst_dot_bien",
    lesson: "Bài 12",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Ở một loài thực vật lưỡng bội có 2n = 14. Một tế bào sinh dục đực trải qua giảm phân; giả sử trong giảm phân I có 1 cặp NST không phân li, giảm phân II diễn ra bình thường. Xét các nhận định sau:",
    items: [
      {
        label: "a",
        text: "Đột biến NST có thể phát sinh do tác nhân vật lí (tia phóng xạ, tia UV), tác nhân hóa học (colchicine) hoặc do rối loạn sinh lí, nội bào.",
        level: "B",
        answer: true,
        explanation: "Các tác nhân này có thể làm đứt gãy NST (gây đột biến cấu trúc) hoặc phá hủy thoi phân bào (gây đột biến số lượng NST)."
      },
      {
        label: "b",
        text: "Kết thúc giảm phân, tế bào trên tạo ra hai loại giao tử mang đột biến số lượng NST là (n + 1 = 8) và (n − 1 = 6).",
        level: "H",
        answer: true,
        explanation: "Vì n = 7, một cặp NST không phân li ở giảm phân I tạo ra hai tế bào con có số NST (n + 1 = 8) và (n − 1 = 6); sau giảm phân II bình thường cho 4 giao tử thuộc 2 loại này."
      },
      {
        label: "c",
        text: "Khi các giao tử đột biến này thụ tinh với giao tử bình thường (n = 7) có thể tạo ra hợp tử thể ba (15 NST) và hợp tử thể một (13 NST).",
        level: "H",
        answer: true,
        explanation: "(n + 1) + n = 2n + 1 = 15 (thể ba); (n − 1) + n = 2n − 1 = 13 (thể một)."
      },
      {
        label: "d",
        text: "Nếu toàn bộ các cặp NST ở loài này đều không phân li trong giảm phân tạo giao tử 2n = 14, khi thụ tinh với giao tử bình thường (n = 7) sẽ tạo ra hợp tử tứ bội có 28 NST.",
        level: "VD",
        answer: false,
        explanation: "Giao tử 2n (14 NST) kết hợp với giao tử bình thường n (7 NST) sẽ tạo ra hợp tử tam bội 3n = 21 NST (không phải tứ bội 4n = 28 NST)."
      }
    ]
  },
  {
    id: "tf_nst_06",
    topic: "tf_nst_dot_bien",
    lesson: "Bài 12",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Lúa mì lục bội hiện đại (Triticum aestivum, bộ NST AABBDD, 2n = 6x = 42) được hình thành trong tự nhiên qua hai lần lai xa kết hợp đa bội hóa từ ba loài lưỡng bội khác nhau: loài A (AA = 14), loài B (BB = 14) và loài D (DD = 14). Xét các nhận định sau:",
    items: [
      {
        label: "a",
        text: "Lúa mì lục bội AABBDD là thể dị đa bội (đa bội khác nguồn) do tế bào chứa bộ NST lưỡng bội của ba loài khác nhau.",
        level: "B",
        answer: true,
        explanation: "Khác với tự đa bội (phát sinh trong nội bộ một loài), dị đa bội hình thành nhờ lai xa giữa các loài khác nhau kết hợp đa bội hóa."
      },
      {
        label: "b",
        text: "Con lai F₁ giữa loài A (AA) và loài B (BB) có bộ NST AB = 14 và có khả năng sinh sản hữu tính bình thường ngay cả khi chưa đa bội hóa.",
        level: "H",
        answer: false,
        explanation: "Bộ NST AB gồm 7 NST loài A và 7 NST loài B không tương đồng nên không thể tiếp hợp trong giảm phân, khiến con lai F₁ bị bất thụ."
      },
      {
        label: "c",
        text: "Sau lần lai xa và đa bội hóa thứ nhất tạo ra lúa mì tứ bội (AABB = 28); khi lai loài này với loài D (DD = 14) tạo con lai ABD = 21 rồi đa bội hóa sẽ thu được lúa mì lục bội AABBDD = 42.",
        level: "H",
        answer: true,
        explanation: "Giao tử AB (14) × giao tử D (7) → con lai ABD (21) bất thụ; khi đa bội hóa gấp đôi bộ NST sẽ tạo ra thể lục bội hữu thụ AABBDD (42 NST)."
      },
      {
        label: "d",
        text: "So với thể tự đa bội có cùng số lượng NST, quá trình giảm phân ở thể dị đa bội hữu thụ diễn ra ổn định hơn vì mỗi NST chỉ bắt cặp với đúng một NST tương đồng cùng loài.",
        level: "VD",
        answer: true,
        explanation: "Trong thể dị đa bội AABBDD, các NST chỉ có một đối tác tương đồng duy nhất cùng nguồn loài nên tạo các cặp lưỡng trị ổn định, hạn chế hiện tượng tiếp hợp rối loạn."
      }
    ]
  },
  {
    id: "tf_nst_07",
    topic: "tf_nst_dot_bien",
    lesson: "Bài 12",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Ở một loài thực vật lưỡng bội có 2n = 12, tổng hàm lượng DNA trong nhân của một tế bào sinh dưỡng bình thường (giai đoạn G₁) là 6,0 pg. Người ta phát hiện 4 thể đột biến (I, II, III, IV) có hàm lượng DNA và số lượng NST ở giai đoạn G₁ lần lượt là:\n• Thể I: 5,5 pg (11 NST).\n• Thể II: 12,0 pg (24 NST).\n• Thể III: 6,2 pg (12 NST).\n• Thể IV: 5,7 pg (12 NST).\nXét các nhận định sau:",
    items: [
      {
        label: "a",
        text: "Đột biến số lượng NST làm thay đổi số lượng NST trong tế bào, còn đột biến cấu trúc NST thường giữ nguyên số lượng NST nhưng làm thay đổi chiều dài hoặc trình tự gene trên NST.",
        level: "B",
        answer: true,
        explanation: "Phân tích đồng thời số lượng NST và hàm lượng DNA giúp phân biệt rõ nhóm đột biến số lượng với nhóm đột biến cấu trúc NST."
      },
      {
        label: "b",
        text: "Thể I là thể một (2n − 1) do mất 1 NST, còn thể II là thể tứ bội (4n) do số lượng NST và hàm lượng DNA đều tăng gấp đôi.",
        level: "H",
        answer: true,
        explanation: "Trung bình 1 NST chứa 6,0 / 12 = 0,5 pg DNA. Thể I có 11 NST (5,5 pg) là thể một (2n − 1); thể II có 24 NST (12,0 pg) là thể tứ bội (4n)."
      },
      {
        label: "c",
        text: "Thể III có 12 NST nhưng hàm lượng DNA tăng lên 6,2 pg nên chắc chắn thuộc dạng đột biến đảo đoạn NST.",
        level: "H",
        answer: false,
        explanation: "Đảo đoạn NST chỉ thay đổi trình tự phân bố gene, không làm thay đổi hàm lượng DNA. Hàm lượng DNA tăng từ 6,0 lên 6,2 pg là đặc trưng của lặp đoạn NST."
      },
      {
        label: "d",
        text: "Thể IV có số lượng NST không đổi (12 NST) nhưng hàm lượng DNA giảm xuống 5,7 pg, có thể được hình thành do đột biến mất đoạn NST.",
        level: "VD",
        answer: true,
        explanation: "Mất đoạn làm giảm kích thước và mất đi một lượng nhỏ vật chất di truyền (ở đây giảm 0,3 pg) trong khi số lượng NST vẫn giữ nguyên là 12."
      }
    ]
  },
  {
    id: "tf_nst_08",
    topic: "tf_nst_dot_bien",
    lesson: "Bài 12",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Phân tích nhiễm sắc thể đồ (karyotype) từ tế bào sinh dưỡng của ba bệnh nhân (M, N, P) thu được kết quả sau:\n• Bệnh nhân M: 47 NST, có 3 NST số 21, cặp NST giới tính XY.\n• Bệnh nhân N: 45 NST, các cặp NST thường bình thường, chỉ có 1 NST giới tính X (XO).\n• Bệnh nhân P: 47 NST, các cặp NST thường bình thường, bộ NST giới tính XXY.\nXét các nhận định sau:",
    items: [
      {
        label: "a",
        text: "Cả ba bệnh nhân M, N, P đều mắc các hội chứng liên quan đến đột biến lệch bội (thể ba hoặc thể một) ở người.",
        level: "B",
        answer: true,
        explanation: "Người bình thường có 2n = 46 NST; các trường hợp 47 (2n + 1) và 45 (2n − 1) đều là đột biến lệch bội."
      },
      {
        label: "b",
        text: "Bệnh nhân M là nam mắc hội chứng Down; bệnh nhân N là nữ mắc hội chứng Turner; bệnh nhân P là nam mắc hội chứng Klinefelter.",
        level: "H",
        answer: true,
        explanation: "Dựa vào NST giới tính: M (XY, 3 NST 21) là nam Down; N (XO) là nữ Turner; P (XXY) là nam Klinefelter."
      },
      {
        label: "c",
        text: "Tần suất sinh con mắc hội chứng Down hoàn toàn độc lập với độ tuổi của người mẹ mang thai.",
        level: "H",
        answer: false,
        explanation: "Nguy cơ sinh con mắc hội chứng Down tăng rõ rệt theo tuổi người mẹ (đặc biệt sau tuổi 35) do tỉ lệ rối loạn phân li cặp NST số 21 trong giảm phân tạo trứng tăng lên."
      },
      {
        label: "d",
        text: "Bệnh nhân P (XXY) có thể hình thành do sự thụ tinh giữa trứng bình thường (X) với tinh trùng bất thường (XY), hoặc giữa trứng bất thường (XX) với tinh trùng bình thường (Y).",
        level: "VD",
        answer: true,
        explanation: "Cả hai tổ hợp (X + XY → XXY) và (XX + Y → XXY) đều tạo ra hợp tử mang bộ NST giới tính XXY gây hội chứng Klinefelter."
      }
    ]
  },
  {
    id: "tf_nst_09",
    topic: "tf_nst_dot_bien",
    lesson: "Bài 12",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Xét một cặp NST tương đồng mang cặp gene dị hợp Aa trong một tế bào sinh tinh đang trải qua quá trình giảm phân (không có trao đổi chéo). Giả sử các cặp NST khác phân li bình thường. Xét các nhận định sau:",
    items: [
      {
        label: "a",
        text: "Trong giảm phân bình thường của tế bào sinh tinh Aa, kì sau I tách hai NST tương đồng kép (AA và aa) về hai cực tế bào, còn kì sau II tách các chromatid chị em thành NST đơn.",
        level: "B",
        answer: true,
        explanation: "Đây là diễn biến cơ bản giúp giảm bộ NST từ 2n kép xuống n đơn ở các giao tử bình thường."
      },
      {
        label: "b",
        text: "Nếu cặp NST mang Aa không phân li ở giảm phân I (giảm phân II bình thường), kết thúc giảm phân sẽ tạo ra 2 tinh trùng chứa AA và 2 tinh trùng chứa aa.",
        level: "H",
        answer: false,
        explanation: "Không phân li ở giảm phân I tạo ra hai tế bào con mang AAaa và 0; sau giảm phân II bình thường sẽ thu được 2 tinh trùng Aa (n + 1) và 2 tinh trùng khuyết NST này (n − 1), không phải AA và aa."
      },
      {
        label: "c",
        text: "Nếu giảm phân I diễn ra bình thường nhưng ở giảm phân II có một tế bào con mang AA bị không phân li (tế bào mang aa phân li bình thường) thì tạo ra 4 tinh trùng thuộc 3 loại: 1 (AA), 1 (khuyết) và 2 (a).",
        level: "H",
        answer: true,
        explanation: "Tế bào AA không phân li ở GPII tạo 1 giao tử AA (n + 1) và 1 giao tử khuyết (n − 1); tế bào aa phân li bình thường tạo 2 giao tử a (n)."
      },
      {
        label: "d",
        text: "Rối loạn phân li xảy ra ở giảm phân I tạo ra 100% giao tử lệch bội (n + 1 và n − 1), còn khi chỉ một tế bào con rối loạn ở giảm phân II thì vẫn tạo ra 50% giao tử bình thường (n).",
        level: "VD",
        answer: true,
        explanation: "So sánh hai trường hợp: rối loạn ở GPI cho 4/4 = 100% giao tử đột biến; rối loạn ở 1 tế bào con tại GPII cho 2/4 = 50% đột biến và 2/4 = 50% bình thường."
      }
    ]
  },

  // ==================== CHỦ ĐỀ 3: tf_quy_luat (Bài 8–11) — 9 câu ====================
  {
    id: "tf_ql_01",
    topic: "tf_quy_luat",
    lesson: "Bài 10",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Ở ruồi giấm, gene B quy định thân xám trội hoàn toàn so với b quy định thân đen; gene V quy định cánh dài trội hoàn toàn so với v quy định cánh cụt. Hai cặp gene này cùng nằm trên một cặp NST thường. Xét phép lai phân tích ruồi đực dị hợp tử P: BV/bv × bv/bv.",
    items: [
      {
        label: "a",
        text: "Liên kết gene hoàn toàn xảy ra khi các gene nằm trên cùng một NST và không có sự trao đổi chéo giữa hai chromatid khác nguồn.",
        level: "B",
        answer: true,
        explanation: "Khi không xảy ra trao đổi chéo, các gene trên cùng một NST luôn di truyền cùng nhau như một nhóm gene liên kết."
      },
      {
        label: "b",
        text: "Ruồi đực BV/bv khi giảm phân (không có hoán vị gene) chỉ tạo ra 2 loại giao tử liên kết là BV và bv với tỉ lệ bằng nhau 1 : 1.",
        level: "H",
        answer: true,
        explanation: "Ở ruồi giấm đực không xảy ra hoán vị gene, nên giảm phân từ BV/bv chỉ tạo 50% BV và 50% bv."
      },
      {
        label: "c",
        text: "Đời con của phép lai phân tích nói trên thu được 4 loại kiểu hình với tỉ lệ 1 : 1 : 1 : 1.",
        level: "H",
        answer: false,
        explanation: "Do liên kết gene hoàn toàn ở ruồi đực, đời con chỉ thu được 2 loại kiểu gene (1 BV/bv : 1 bv/bv) tương ứng 2 loại kiểu hình: 50% thân xám, cánh dài : 50% thân đen, cánh cụt."
      },
      {
        label: "d",
        text: "Hiện tượng liên kết gene hoàn toàn giúp hạn chế sự xuất hiện biến dị tổ hợp và đảm bảo sự di truyền bền vững của từng nhóm tính trạng.",
        level: "VD",
        answer: true,
        explanation: "Nhờ liên kết gene hoàn toàn, các tổ hợp gene quý trên cùng một NST được bảo toàn ổn định qua các thế hệ."
      }
    ]
  },
  {
    id: "tf_ql_02",
    topic: "tf_quy_luat",
    lesson: "Bài 10",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Cho một cá thể có kiểu gene AB/ab (hai cặp gene nằm trên cùng một cặp NST thường) tiến hành giảm phân có xảy ra hoán vị gene với tần số f = 20%. Xét các nhận định sau:",
    items: [
      {
        label: "a",
        text: "Hoán vị gene là hệ quả của hiện tượng trao đổi chéo giữa hai chromatid không chị em của cặp NST tương đồng ở kì đầu giảm phân I.",
        level: "B",
        answer: true,
        explanation: "Trao đổi chéo giữa hai chromatid khác nguồn làm đổi vị trí các allele tương ứng, tạo ra các giao tử tái tổ hợp (giao tử hoán vị)."
      },
      {
        label: "b",
        text: "Khoảng cách tương đối giữa hai gene A và B trên bản đồ di truyền là 20 cM (centimorgan).",
        level: "H",
        answer: true,
        explanation: "Theo quy ước bản đồ di truyền: 1% tần số hoán vị gene tương ứng với 1 cM. Vậy f = 20% ⇒ khoảng cách là 20 cM."
      },
      {
        label: "c",
        text: "Trong giảm phân, mỗi loại giao tử liên kết (AB, ab) chiếm tỉ lệ 10% và mỗi loại giao tử hoán vị (Ab, aB) chiếm tỉ lệ 40%.",
        level: "H",
        answer: false,
        explanation: "Ngược lại: tỉ lệ mỗi loại giao tử liên kết là (1 − f)/2 = (1 − 0,20)/2 = 40%; tỉ lệ mỗi loại giao tử hoán vị là f/2 = 0,20/2 = 10%."
      },
      {
        label: "d",
        text: "Nếu cho cơ thể AB/ab nói trên lai phân tích (× ab/ab), đời con thu được kiểu hình đồng hợp lặn ab/ab chiếm tỉ lệ 40%.",
        level: "VD",
        answer: true,
        explanation: "Cơ thể AB/ab cho giao tử ab = 40%, cơ thể ab/ab cho 100% giao tử ab ⇒ ab/ab = 0,40 × 1 = 40%."
      }
    ]
  },
  {
    id: "tf_ql_03",
    topic: "tf_quy_luat",
    lesson: "Bài 10",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Ở một loài thực vật, A: thân cao trội hoàn toàn so với a: thân thấp; B: hoa đỏ trội hoàn toàn so với b: hoa trắng. Lai phân tích một cây dị hợp tử hai cặp gene thu được đời con gồm: 175 cây cao, trắng : 175 cây thấp, đỏ : 75 cây cao, đỏ : 75 cây thấp, trắng. Xét các nhận định sau:",
    items: [
      {
        label: "a",
        text: "Phép lai phân tích là phép lai giữa cơ thể mang kiểu hình trội với cơ thể đồng hợp lặn về tất cả các cặp gene đang xét.",
        level: "B",
        answer: true,
        explanation: "Phép lai phân tích giúp xác định kiểu gene và tần số hoán vị gene vì cá thể đồng hợp lặn chỉ tạo một loại giao tử lặn (ab)."
      },
      {
        label: "b",
        text: "Cây dị hợp tử đem lai phân tích có kiểu gene là Ab/aB.",
        level: "H",
        answer: true,
        explanation: "Hai kiểu hình chiếm tỉ lệ lớn (mỗi loại 175/500 = 35%) là cao, trắng (Ab/ab) và thấp, đỏ (aB/ab) ⇒ giao tử liên kết là Ab và aB ⇒ kiểu gene là Ab/aB."
      },
      {
        label: "c",
        text: "Tần số hoán vị gene giữa hai locus A và B là 15%.",
        level: "H",
        answer: false,
        explanation: "Tổng số cá thể = 500. Tần số hoán vị gene f = (số cá thể hoán vị / tổng số) × 100% = (75 + 75) / 500 × 100% = 30% (15% chỉ là tỉ lệ 1 loại giao tử hoán vị)."
      },
      {
        label: "d",
        text: "Nếu cho cây dị hợp tử Ab/aB nói trên tự thụ phấn (giả sử hoán vị gene xảy ra ở cả hai giới với tần số 30%), tỉ lệ kiểu hình thân thấp, hoa trắng (ab/ab) ở đời con là 2,25%.",
        level: "VD",
        answer: true,
        explanation: "Với kiểu gene Ab/aB và f = 30%, giao tử hoán vị ab chiếm 15% = 0,15 ở cả 2 bên ⇒ ab/ab = 0,15 × 0,15 = 0,0225 = 2,25%."
      }
    ]
  },
  {
    id: "tf_ql_04",
    topic: "tf_quy_luat",
    lesson: "Bài 9",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Ở ruồi giấm, gene quy định màu mắt nằm trên vùng không tương đồng của NST giới tính X (allele W: mắt đỏ trội hoàn toàn so với w: mắt trắng). Xét phép lai P: ruồi cái mắt đỏ dị hợp (XᵂXʷ) × ruồi đực mắt đỏ (XᵂY).",
    items: [
      {
        label: "a",
        text: "Ở ruồi giấm, giới cái có cặp NST giới tính XX (giới đồng giao tử) và giới đực có cặp NST giới tính XY (giới dị giao tử).",
        level: "B",
        answer: true,
        explanation: "Tương tự người và động vật có vú, ruồi giấm có cơ chế xác định giới tính kiểu XX – XY."
      },
      {
        label: "b",
        text: "Ở đời con F₁, 100% ruồi cái có mắt đỏ, còn ở ruồi đực có 50% mắt đỏ và 50% mắt trắng.",
        level: "H",
        answer: true,
        explanation: "Phép lai XᵂXʷ × XᵂY cho tỉ lệ kiểu gene F₁: 1 XᵂXᵂ : 1 XᵂXʷ : 1 XᵂY : 1 XʷY. Toàn bộ ruồi cái đều có Xᵂ nên mắt đỏ; ruồi đực gồm 1/2 XᵂY (đỏ) : 1/2 XʷY (trắng)."
      },
      {
        label: "c",
        text: "Trong phép lai nói trên, toàn bộ số ruồi F₁ mang kiểu hình mắt trắng đều là ruồi cái.",
        level: "H",
        answer: false,
        explanation: "Tất cả ruồi mắt trắng ở F₁ có kiểu gene XʷY nên đều là ruồi đực (không có ruồi cái mắt trắng)."
      },
      {
        label: "d",
        text: "Tỉ lệ cá thể F₁ có kiểu gene dị hợp tử (XᵂXʷ) chiếm 25% tổng số cá thể đời con.",
        level: "VD",
        answer: true,
        explanation: "Trong 4 tổ hợp giao tử ngang nhau ở F₁ (1/4 XᵂXᵂ : 1/4 XᵂXʷ : 1/4 XᵂY : 1/4 XʷY), chỉ có XᵂXʷ là dị hợp tử, chiếm 1/4 = 25%."
      }
    ]
  },
  {
    id: "tf_ql_05",
    topic: "tf_quy_luat",
    lesson: "Bài 8",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Ở đậu Hà Lan, A: hạt vàng trội hoàn toàn so với a: hạt xanh; B: vỏ trơn trội hoàn toàn so với b: vỏ nhăn. Hai cặp gene nằm trên hai cặp NST tương đồng khác nhau. Xét phép lai P: AaBb × AaBb.",
    items: [
      {
        label: "a",
        text: "Theo quy luật phân li độc lập của Mendel, các cặp allele nằm trên các cặp NST tương đồng khác nhau sẽ phân li độc lập với nhau trong quá trình giảm phân.",
        level: "B",
        answer: true,
        explanation: "Vì nằm trên các cặp NST khác nhau, sự phân li của cặp allele này không phụ thuộc vào sự phân li của cặp allele kia."
      },
      {
        label: "b",
        text: "Đời con F₁ có 9 loại kiểu gene và 4 loại kiểu hình phân li theo tỉ lệ 9 : 3 : 3 : 1.",
        level: "H",
        answer: true,
        explanation: "Số kiểu gene = 3 × 3 = 9; tỉ lệ kiểu hình = (3 : 1) × (3 : 1) = 9 : 3 : 3 : 1."
      },
      {
        label: "c",
        text: "Trong số các cây hạt vàng, vỏ trơn thu được ở F₁, cây có kiểu gene thuần chủng (AABB) chiếm tỉ lệ 1/16.",
        level: "H",
        answer: false,
        explanation: "1/16 là tỉ lệ AABB so với TỔNG SỐ cá thể F₁. Còn trong số cây hạt vàng, vỏ trơn (chiếm 9/16), tỉ lệ cây thuần chủng AABB là (1/16) / (9/16) = 1/9."
      },
      {
        label: "d",
        text: "Tỉ lệ cá thể F₁ mang kiểu hình trội về đúng 1 trong 2 tính trạng (vàng, nhăn hoặc xanh, trơn) chiếm 37,5%.",
        level: "VD",
        answer: true,
        explanation: "Tỉ lệ vàng, nhăn (A-bb) là 3/16; xanh, trơn (aaB-) là 3/16. Tổng = 6/16 = 3/8 = 37,5%."
      }
    ]
  },
  {
    id: "tf_ql_06",
    topic: "tf_quy_luat",
    lesson: "Bài 9",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Ở gà (cơ chế xác định giới tính kiểu ZZ – ZW), gene B quy định lông vằn trội hoàn toàn so với allele b quy định lông không vằn, nằm trên vùng không tương đồng của NST giới tính Z. Xét phép lai P: gà trống lông không vằn (ZᵇZᵇ) × gà mái lông vằn (ZᴮW).",
    items: [
      {
        label: "a",
        text: "Ở gà, giới đực (gà trống) là giới đồng giao tử (ZZ), còn giới cái (gà mái) là giới dị giao tử (ZW).",
        level: "B",
        answer: true,
        explanation: "Khác với động vật có vú và ruồi giấm (XX – XY), ở chim, gà, bướm thì giới đực là ZZ và giới cái là ZW."
      },
      {
        label: "b",
        text: "Ở đời con F₁, 100% gà trống có lông vằn (ZᴮZᵇ) và 100% gà mái có lông không vằn (ZᵇW).",
        level: "H",
        answer: true,
        explanation: "P: ZᵇZᵇ × ZᴮW cho 2 loại kiểu gene ở F₁ là 1 ZᴮZᵇ (trống, lông vằn) : 1 ZᵇW (mái, lông không vằn)."
      },
      {
        label: "c",
        text: "Hiện tượng di truyền nói trên ở gà được gọi là di truyền thẳng theo dòng bố.",
        level: "H",
        answer: false,
        explanation: "Đây là hiện tượng di truyền chéo (gà trống F₁ mang kiểu hình của gà mái P, gà mái F₁ mang kiểu hình của gà trống P), không phải di truyền thẳng."
      },
      {
        label: "d",
        text: "Trong thực tiễn chăn nuôi gà, người ta ứng dụng phép lai này để phân biệt sớm giới tính gà con ngay từ khi mới nở dựa vào màu lông.",
        level: "VD",
        answer: true,
        explanation: "Vì 100% gà con lông vằn là trống và 100% gà con lông không vằn là mái nên giúp phân loại giới tính nhanh, chính xác và không gây hại cho gà con."
      }
    ]
  },
  {
    id: "tf_ql_07",
    topic: "tf_quy_luat",
    lesson: "Bài 8",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Ở một loài thực vật, màu sắc hoa do hai cặp gene không allele (A, a và B, b) phân li độc lập cùng tương tác bổ sung quy định: kiểu gene có mặt cả hai allele trội (A-B-) cho hoa đỏ; các kiểu gene còn lại (A-bb, aaB-, aabb) đều cho hoa trắng. Cho hai cây hoa đỏ dị hợp hai cặp gene lai với nhau (P: AaBb × AaBb).",
    items: [
      {
        label: "a",
        text: "Tương tác bổ sung là hiện tượng hai hay nhiều gene không allele cùng tác động phối hợp để quy định sự hình thành một kiểu hình chung.",
        level: "B",
        answer: true,
        explanation: "Trong tương tác bổ sung kiểu 9 : 7, sự có mặt đồng thời của cả allele trội A và B mới tạo ra sản phẩm quy định màu hoa đỏ."
      },
      {
        label: "b",
        text: "Đời con F₁ thu được tỉ lệ kiểu hình là 9 cây hoa đỏ : 7 cây hoa trắng.",
        level: "H",
        answer: true,
        explanation: "Tỉ lệ A-B- = 9/16 (hoa đỏ); tổng tỉ lệ A-bb + aaB- + aabb = 3/16 + 3/16 + 1/16 = 7/16 (hoa trắng)."
      },
      {
        label: "c",
        text: "Trong số các cây hoa trắng thu được ở F₁, tỉ lệ cây có kiểu gene thuần chủng chiếm 1/7.",
        level: "H",
        answer: false,
        explanation: "Trong 7/16 hoa trắng có các kiểu gene thuần chủng gồm 1/16 AAbb, 1/16 aaBB và 1/16 aabb (tổng 3/16). Do đó tỉ lệ cây thuần chủng trong số hoa trắng là (3/16)/(7/16) = 3/7."
      },
      {
        label: "d",
        text: "Nếu chọn một cây hoa đỏ ở F₁ cho tự thụ phấn, đời con sẽ không xuất hiện hoa trắng nếu cây được chọn có kiểu gene AABB, và có 7/16 hoa trắng nếu cây được chọn có kiểu gene AaBb.",
        level: "VD",
        answer: true,
        explanation: "AABB × AABB → 100% AABB (hoa đỏ, 0% trắng); còn AaBb × AaBb → 9/16 hoa đỏ : 7/16 hoa trắng."
      }
    ]
  },
  {
    id: "tf_ql_08",
    topic: "tf_quy_luat",
    lesson: "Bài 10",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Ở ruồi giấm, A: thân xám trội hoàn toàn so với a: thân đen; B: cánh dài trội hoàn toàn so với b: cánh cụt. Hai cặp gene cùng nằm trên một cặp NST thường. Cho ruồi cái dị hợp hai cặp gene (AB/ab) lai với ruồi đực dị hợp hai cặp gene (AB/ab). Ở đời con F₁ thu được 20% ruồi thân đen, cánh cụt (ab/ab). Biết ở ruồi giấm đực không xảy ra hoán vị gene.",
    items: [
      {
        label: "a",
        text: "Ở ruồi giấm, hiện tượng hoán vị gene chỉ xảy ra ở giới cái trong quá trình giảm phân, không xảy ra ở giới đực.",
        level: "B",
        answer: true,
        explanation: "Đây là đặc điểm di truyền đặc trưng ở ruồi giấm được Morgan phát hiện."
      },
      {
        label: "b",
        text: "Do không xảy ra hoán vị gene nên ruồi đực AB/ab tạo ra 4 loại giao tử với tỉ lệ bằng nhau 1 : 1 : 1 : 1.",
        level: "H",
        answer: false,
        explanation: "Vì liên kết gene hoàn toàn, ruồi đực AB/ab chỉ tạo ra đúng 2 loại giao tử liên kết là AB và ab với tỉ lệ mỗi loại 50%."
      },
      {
        label: "c",
        text: "Giao tử ab do ruồi cái tạo ra chiếm tỉ lệ 40%, suy ra tần số hoán vị gene ở ruồi cái là 20%.",
        level: "H",
        answer: true,
        explanation: "Ta có ab/ab = 0,20 = 0,50 (đực) × ab (cái) ⇒ ab (cái) = 0,40 (40%). Vì ab là giao tử liên kết nên f = 1 − 2 × 0,40 = 0,20 = 20%."
      },
      {
        label: "d",
        text: "Ở đời con F₁, tỉ lệ ruồi thân xám, cánh dài (A-B-) chiếm 70% và tỉ lệ ruồi thân xám, cánh cụt (A-bb) chiếm 5%.",
        level: "VD",
        answer: true,
        explanation: "Ruồi cái tạo 0,4 AB : 0,4 ab : 0,1 Ab : 0,1 aB; ruồi đực tạo 0,5 AB : 0,5 ab. Do đó A-B- = 0,5 + 0,5×0,4 = 0,70 (70%); A-bb = 0,5×0,1 = 0,05 (5%)."
      }
    ]
  },
  {
    id: "tf_ql_09",
    topic: "tf_quy_luat",
    lesson: "Bài 10",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Xét cơ thể đực có kiểu gene AB/ab (hai cặp gene cùng nằm trên một cặp NST thường). Trong giảm phân tạo tinh trùng có xảy ra trao đổi chéo giữa hai chromatid không chị em tại vùng giữa hai gene A và B. Xét các nhận định sau:",
    items: [
      {
        label: "a",
        text: "Sự trao đổi chéo giữa hai chromatid không chị em của cặp NST tương đồng diễn ra ở kì đầu của giảm phân I.",
        level: "B",
        answer: true,
        explanation: "Vào kì đầu I, các NST kép tương đồng tiếp hợp và có thể trao đổi các đoạn tương ứng cho nhau."
      },
      {
        label: "b",
        text: "Nếu chỉ có 1 tế bào sinh tinh AB/ab giảm phân có trao đổi chéo tại 1 điểm giữa A và B thì sẽ tạo ra 4 tinh trùng thuộc 4 loại: AB, Ab, aB, ab với tỉ lệ 1 : 1 : 1 : 1.",
        level: "H",
        answer: true,
        explanation: "Trong 4 chromatid của cặp NST kép có 2 chromatid không trao đổi (cho AB, ab) và 2 chromatid trao đổi (cho Ab, aB) nên tỉ lệ 4 tinh trùng là 1 : 1 : 1 : 1."
      },
      {
        label: "c",
        text: "Nếu có 100 tế bào sinh tinh AB/ab giảm phân, trong đó có 20 tế bào xảy ra trao đổi chéo giữa A và B, thì tần số hoán vị gene là 20%.",
        level: "H",
        answer: false,
        explanation: "20 tế bào trao đổi chéo tạo 40 giao tử hoán vị (20 Ab + 20 aB) trên tổng số 100 × 4 = 400 giao tử ⇒ f = 40 / 400 = 10% (bằng một nửa tỉ lệ tế bào có trao đổi chéo)."
      },
      {
        label: "d",
        text: "Với kết quả ở nhận định c (20 trong 100 tế bào có trao đổi chéo), trong tổng số tinh trùng tạo ra có 45% tinh trùng mang kiểu gene AB và 5% tinh trùng mang kiểu gene Ab.",
        level: "VD",
        answer: true,
        explanation: "Với f = 10%, tỉ lệ giao tử liên kết AB = (1 − 0,10)/2 = 45%; tỉ lệ giao tử hoán vị Ab = 0,10/2 = 5%."
      }
    ]
  },

  // ==================== CHỦ ĐỀ 4: tf_nguoi_y_hoc (Bài 13) — 9 câu ====================
  {
    id: "tf_ny_01",
    topic: "tf_nguoi_y_hoc",
    lesson: "Bài 13",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Bệnh bạch tạng ở người do allele lặn a nằm trên NST thường quy định; allele A quy định da bình thường. Một cặp vợ chồng đều có da bình thường sinh được một người con gái mắc bệnh bạch tạng.",
    items: [
      {
        label: "a",
        text: "Bệnh bạch tạng là bệnh di truyền đơn gene do đột biến allele lặn trên nhiễm sắc thể thường gây ra.",
        level: "B",
        answer: true,
        explanation: "Người mang kiểu gene đồng hợp lặn aa không tổng hợp được sắc tố melanin nên có da, tóc, mắt trắng bệch."
      },
      {
        label: "b",
        text: "Cả hai vợ chồng trong gia đình nói trên đều có kiểu gene dị hợp tử Aa.",
        level: "H",
        answer: true,
        explanation: "Vì con gái mắc bệnh có kiểu gene aa nên mỗi người bố và mẹ phải truyền cho con một allele a. Mà bố mẹ đều bình thường nên kiểu gene bắt buộc là Aa."
      },
      {
        label: "c",
        text: "Xác suất để đứa con tiếp theo của cặp vợ chồng này không bị bệnh bạch tạng là 50%.",
        level: "H",
        answer: false,
        explanation: "Phép lai Aa × Aa cho đời con gồm 1 AA : 2 Aa : 1 aa. Do đó xác suất sinh con bình thường (AA hoặc Aa) là 3/4 = 75%, bị bệnh là 25%."
      },
      {
        label: "d",
        text: "Xác suất để cặp vợ chồng này sinh đứa con tiếp theo là con trai và không mắc bệnh bạch tạng là 37,5%.",
        level: "VD",
        answer: true,
        explanation: "Xác suất sinh con trai là 1/2; xác suất không mắc bệnh là 3/4. Vậy xác suất kết hợp = 1/2 × 3/4 = 3/8 = 37,5%."
      }
    ]
  },
  {
    id: "tf_ny_02",
    topic: "tf_nguoi_y_hoc",
    lesson: "Bài 13",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Bệnh máu khó đông ở người do allele lặn h nằm trên vùng không tương đồng của NST giới tính X quy định (allele H quy định máu đông bình thường). Một người phụ nữ bình thường có bố ruột bị bệnh máu khó đông kết hôn với một người đàn ông bình thường.",
    items: [
      {
        label: "a",
        text: "Bệnh máu khó đông có hiện tượng di truyền chéo: bố truyền allele bệnh trên NST X cho con gái, mẹ truyền allele bệnh cho con trai.",
        level: "B",
        answer: true,
        explanation: "Do gene nằm trên vùng không tương đồng của X nên allele bệnh di truyền chéo giữa hai giới qua các thế hệ."
      },
      {
        label: "b",
        text: "Người phụ nữ trong bài chắc chắn có kiểu gene dị hợp tử XᴴXʰ.",
        level: "H",
        answer: true,
        explanation: "Bố ruột bị bệnh có kiểu gene XʰY nên luôn truyền NST Xʰ cho con gái. Vì người phụ nữ có kiểu hình bình thường nên kiểu gene bắt buộc là XᴴXʰ."
      },
      {
        label: "c",
        text: "Cặp vợ chồng này có khả năng sinh được con gái mắc bệnh máu khó đông.",
        level: "H",
        answer: false,
        explanation: "Người chồng bình thường có kiểu gene XᴴY nên mọi con gái đều nhận NST Xᴴ từ bố ⇒ 100% con gái có máu đông bình thường."
      },
      {
        label: "d",
        text: "Xác suất để cặp vợ chồng này sinh được một đứa con trai bị bệnh máu khó đông là 25%.",
        level: "VD",
        answer: true,
        explanation: "Phép lai XᴴXʰ × XᴴY cho F₁: 1/4 XᴴXᴴ : 1/4 XᴴXʰ : 1/4 XᴴY : 1/4 XʰY. Con trai bị bệnh (XʰY) chiếm 1/4 = 25%."
      }
    ]
  },
  {
    id: "tf_ny_03",
    topic: "tf_nguoi_y_hoc",
    lesson: "Bài 13",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Xét một phả hệ về bệnh di truyền X: Ông nội và bà nội đều bình thường, sinh ra bố bình thường và cô ruột bị bệnh X. Ông ngoại và bà ngoại đều bình thường, sinh ra mẹ bình thường và cậu ruột bị bệnh X. Bố và mẹ đều bình thường kết hôn với nhau.",
    items: [
      {
        label: "a",
        text: "Phương pháp nghiên cứu phả hệ được dùng để theo dõi sự di truyền của một tính trạng qua nhiều thế hệ trong gia đình nhằm xác định quy luật di truyền.",
        level: "B",
        answer: true,
        explanation: "Vì người sinh sản chậm, ít con và không thể lai thí nghiệm nên phả hệ là phương pháp chủ yếu để nghiên cứu di truyền người."
      },
      {
        label: "b",
        text: "Bệnh X do allele lặn nằm trên nhiễm sắc thể thường quy định.",
        level: "H",
        answer: true,
        explanation: "Bố mẹ bình thường sinh con bị bệnh ⇒ bệnh do allele lặn. Cô ruột (nữ) bị bệnh nhưng ông nội bình thường ⇒ loại trừ lặn trên X; vậy bệnh do allele lặn trên NST thường."
      },
      {
        label: "c",
        text: "Cả bố và mẹ chắc chắn đều có kiểu gene dị hợp tử Aa.",
        level: "H",
        answer: false,
        explanation: "Ông bà nội và ngoại đều Aa × Aa sinh ra người bình thường nên bố và mẹ chỉ có xác suất kiểu gene là 1/3 AA : 2/3 Aa (không chắc chắn 100% là Aa)."
      },
      {
        label: "d",
        text: "Xác suất để bố và mẹ sinh người con đầu lòng mắc bệnh X là 1/9.",
        level: "VD",
        answer: true,
        explanation: "Xác suất sinh con bị bệnh (aa) = (xác suất bố Aa) × (xác suất mẹ Aa) × (1/4) = (2/3) × (2/3) × (1/4) = 4/36 = 1/9."
      }
    ]
  },
  {
    id: "tf_ny_04",
    topic: "tf_nguoi_y_hoc",
    lesson: "Bài 13",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Phenylketonuria (PKU) và Thalassemia (tan máu bẩm sinh) là hai bệnh di truyền phân tử thường gặp được đề cập trong tư vấn di truyền y học. Xét các nhận định sau:",
    items: [
      {
        label: "a",
        text: "Bệnh phenylketonuria (PKU) là bệnh rối loạn chuyển hóa amino acid phenylalanine do đột biến allele lặn trên NST thường.",
        level: "B",
        answer: true,
        explanation: "Thiếu enzyme chuyển hóa phenylalanine khiến chất này tích tụ gây độc cho hệ thần kinh và dẫn đến thiểu năng trí tuệ."
      },
      {
        label: "b",
        text: "Nếu được sàng lọc sơ sinh sớm và thực hiện chế độ ăn kiêng giảm phenylalanine kịp thời, trẻ mắc bệnh PKU vẫn có thể phát triển bình thường.",
        level: "H",
        answer: true,
        explanation: "Đây là ví dụ điển hình về việc can thiệp môi trường (dinh dưỡng) giúp hạn chế tác hại biểu hiện của kiểu gene đột biến."
      },
      {
        label: "c",
        text: "Bệnh Thalassemia là bệnh do đột biến gene trội nằm trên NST Y gây ra nên chỉ biểu hiện ở nam giới.",
        level: "H",
        answer: false,
        explanation: "Thalassemia là bệnh rối loạn tổng hợp chuỗi globin của hemoglobin do đột biến gene trên NST thường, có thể gặp ở cả nam và nữ."
      },
      {
        label: "d",
        text: "Nếu cả hai vợ chồng đều là người lành mang gene bệnh Thalassemia (dị hợp tử Aa) thì xác suất sinh con mắc bệnh thể nặng (aa) là 25%.",
        level: "VD",
        answer: true,
        explanation: "Theo quy luật phân li: Aa × Aa cho 1/4 aa (25%). Vì vậy sàng lọc tiền hôn nhân rất quan trọng để phòng tránh sinh con mắc bệnh thể nặng."
      }
    ]
  },
  {
    id: "tf_ny_05",
    topic: "tf_nguoi_y_hoc",
    lesson: "Bài 13",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Y học hiện đại ứng dụng nhiều thành tựu của di truyền học như tư vấn di truyền, sàng lọc trước sinh (chọc ối, sinh thiết tua nhau thai) và liệu pháp gene để bảo vệ vốn gene loài người. Xét các nhận định sau:",
    items: [
      {
        label: "a",
        text: "Sàng lọc trước sinh nhằm phát hiện sớm các bất thường di truyền ở thai nhi bằng các kĩ thuật như siêu âm, chọc ối hoặc sinh thiết tua nhau thai.",
        level: "B",
        answer: true,
        explanation: "Các kĩ thuật xâm lấn (chọc ối, sinh thiết tua nhau thai) giúp thu thập tế bào thai để làm nhiễm sắc thể đồ hoặc xét nghiệm DNA."
      },
      {
        label: "b",
        text: "Làm nhiễm sắc thể đồ (karyotype) từ tế bào thai thu được qua chọc ối có thể phát hiện chính xác hội chứng Down.",
        level: "H",
        answer: true,
        explanation: "Nhiễm sắc thể đồ cho phép quan sát trực tiếp số lượng NST trong tế bào thai, qua đó khẳng định có 3 NST số 21 hay không."
      },
      {
        label: "c",
        text: "Liệu pháp gene hiện nay đã cho phép thay thế hoàn toàn gene đột biến trong mọi tế bào của cơ thể người lớn một cách đơn giản và an toàn tuyệt đối.",
        level: "H",
        answer: false,
        explanation: "Liệu pháp gene vẫn còn nhiều rào cản kĩ thuật (vector vận chuyển, nguy cơ đột biến chèn, phản ứng miễn dịch, chi phí rất cao), nên chưa thể áp dụng đơn giản tuyệt đối cho mọi tế bào."
      },
      {
        label: "d",
        text: "Khi người vợ mang thai khoảng tuần thứ 16 (lượng nước ối đã đủ lớn) và thuộc nhóm nguy cơ cao, kĩ thuật chọc ối là lựa chọn phù hợp để phân tích NST và DNA của thai nhi.",
        level: "VD",
        answer: true,
        explanation: "Chọc ối thường thực hiện từ tuần 15–18 của thai kì khi thể tích nước ối đủ an toàn, trong khi sinh thiết tua nhau thai thường thực hiện sớm hơn (tuần 10–13)."
      }
    ]
  },
  {
    id: "tf_nyh_06",
    topic: "tf_nguoi_y_hoc",
    lesson: "Bài 13",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Bệnh Huntington (rối loạn thần kinh tiến triển) ở người là một bệnh di truyền do allele trội H nằm trên nhiễm sắc thể thường quy định; allele lặn h quy định kiểu hình bình thường. Một cặp vợ chồng đều mắc bệnh này đã sinh được một người con trai bình thường. Xét các nhận định sau:",
    items: [
      {
        label: "a",
        text: "Đối với bệnh di truyền do allele trội trên NST thường, chỉ cần mang ít nhất một allele trội (HH hoặc Hh) trong kiểu gene là người đó sẽ biểu hiện bệnh.",
        level: "B",
        answer: true,
        explanation: "Vì allele H trội hoàn toàn so với h nên cả người đồng hợp trội (HH) và dị hợp tử (Hh) đều mắc bệnh."
      },
      {
        label: "b",
        text: "Cả hai vợ chồng trong gia đình nói trên đều chắc chắn có kiểu gene dị hợp tử Hh.",
        level: "H",
        answer: true,
        explanation: "Con trai bình thường có kiểu gene hh nên bắt buộc phải nhận allele h từ cả bố và mẹ; mà cả bố mẹ đều mắc bệnh nên kiểu gene của họ là Hh."
      },
      {
        label: "c",
        text: "Xác suất để đứa con tiếp theo của cặp vợ chồng này không mắc bệnh Huntington là 50%.",
        level: "H",
        answer: false,
        explanation: "Phép lai Hh × Hh cho tỉ lệ đời con gồm 3/4 H- (bệnh) : 1/4 hh (bình thường). Do đó xác suất sinh con không mắc bệnh là 25%, không phải 50%."
      },
      {
        label: "d",
        text: "Nếu người con trai bình thường nói trên kết hôn với một người phụ nữ bình thường không mang allele bệnh thì xác suất con của họ mắc bệnh Huntington là 0%.",
        level: "VD",
        answer: true,
        explanation: "Cả hai vợ chồng đều có kiểu gene hh (hh × hh → 100% hh) nên không thể sinh con mắc bệnh."
      }
    ]
  },
  {
    id: "tf_nyh_07",
    topic: "tf_nguoi_y_hoc",
    lesson: "Bài 13",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Hội chứng còi xương kháng vitamin D ở người do allele trội D nằm trên vùng không tương đồng của NST giới tính X quy định; allele lặn d quy định kiểu hình bình thường. Xét một gia đình có người bố mắc bệnh và người mẹ hoàn toàn bình thường.",
    items: [
      {
        label: "a",
        text: "Gene quy định bệnh nằm trên vùng không tương đồng của NST X nên không có allele tương ứng trên NST Y.",
        level: "B",
        answer: true,
        explanation: "Ở nam giới (XY), mỗi gene trên vùng không tương đồng của X chỉ tồn tại một bản sao duy nhất."
      },
      {
        label: "b",
        text: "Kiểu gene của người bố là XᴰY và kiểu gene của người mẹ là XᵈXᵈ.",
        level: "H",
        answer: true,
        explanation: "Bố mắc bệnh trội liên kết X nên mang XᴰY; mẹ bình thường nên mang đồng hợp lặn XᵈXᵈ."
      },
      {
        label: "c",
        text: "Cặp vợ chồng này có khả năng sinh được con trai mắc hội chứng còi xương kháng vitamin D.",
        level: "H",
        answer: false,
        explanation: "Người bố luôn truyền NST Y cho con trai và người mẹ chỉ truyền NST Xᵈ ⇒ 100% con trai có kiểu gene XᵈY (bình thường)."
      },
      {
        label: "d",
        text: "Toàn bộ các người con gái sinh ra từ cặp vợ chồng trên đều mắc bệnh (100% mang kiểu gene XᴰXᵈ).",
        level: "VD",
        answer: true,
        explanation: "Mọi con gái đều nhận NST Xᴰ từ bố và NST Xᵈ từ mẹ nên 100% con gái có kiểu gene XᴰXᵈ và biểu hiện bệnh."
      }
    ]
  },
  {
    id: "tf_nyh_08",
    topic: "tf_nguoi_y_hoc",
    lesson: "Bài 13",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Luật Hôn nhân và Gia đình ở Việt Nam quy định nghiêm cấm kết hôn hoặc chung sống như vợ chồng giữa những người có họ trong phạm vi ba đời. Xét các nhận định về cơ sở di truyền học của quy định này:",
    items: [
      {
        label: "a",
        text: "Kết hôn cận huyết làm tăng nguy cơ xuất hiện các bệnh, tật di truyền lặn nguy hiểm ở thế hệ con cháu.",
        level: "B",
        answer: true,
        explanation: "Những người có quan hệ họ hàng gần có xác suất cao cùng mang chung allele lặn có hại thừa hưởng từ tổ tiên."
      },
      {
        label: "b",
        text: "Hôn nhân cận huyết làm tăng tỉ lệ kiểu gene dị hợp tử và làm giảm tỉ lệ kiểu gene đồng hợp lặn trong quần thể.",
        level: "H",
        answer: false,
        explanation: "Ngược lại: kết hôn cận huyết làm GIẢM tỉ lệ kiểu gene dị hợp tử và làm TĂNG tỉ lệ kiểu gene đồng hợp (bao gồm đồng hợp lặn có hại)."
      },
      {
        label: "c",
        text: "Kết hôn cận huyết không trực tiếp làm thay đổi tần số allele trong quần thể mà chủ yếu làm thay đổi thành phần kiểu gene theo hướng tăng đồng hợp tử.",
        level: "H",
        answer: true,
        explanation: "Đây là đặc điểm di truyền của giao phối không ngẫu nhiên (tự phối, giao phối gần)."
      },
      {
        label: "d",
        text: "Nếu một allele lặn gây bệnh có tần số q = 0,01 trong quần thể giao phối ngẫu nhiên (tỉ lệ mắc bệnh chỉ 0,01%), nhưng hai người họ hàng đều dị hợp tử (Aa) kết hôn với nhau thì xác suất sinh con mắc bệnh tăng lên tới 25%.",
        level: "VD",
        answer: true,
        explanation: "Trong quần thể cân bằng, q² = (0,01)² = 0,0001 = 0,01%. Khi hai người dị hợp Aa × Aa kết hôn, tỉ lệ aa = 1/4 = 25% (cao gấp 2 500 lần)."
      }
    ]
  },
  {
    id: "tf_nyh_09",
    topic: "tf_nguoi_y_hoc",
    lesson: "Bài 13",
    source: "Ôn tập CK1 chuẩn ma trận",
    stem: "Ở người, nhóm máu ABO do 3 allele Iᴬ, Iᴮ, Iᴼ trên NST số 9 quy định (Iᴬ, Iᴮ đồng trội và trội hoàn toàn so với Iᴼ). Bệnh bạch tạng do allele lặn a trên một cặp NST thường khác quy định (A quy định da bình thường). Xét một gia đình: bố có nhóm máu A, da bình thường; mẹ có nhóm máu B, da bình thường; đứa con đầu lòng của họ có nhóm máu O và bị bệnh bạch tạng.",
    items: [
      {
        label: "a",
        text: "Vì hai gene quy định nhóm máu ABO và bệnh bạch tạng nằm trên hai cặp NST thường khác nhau nên chúng di truyền phân li độc lập với nhau.",
        level: "B",
        answer: true,
        explanation: "Theo quy luật phân li độc lập, các cặp gene trên các cặp NST tương đồng khác nhau phân li độc lập khi giảm phân."
      },
      {
        label: "b",
        text: "Kiểu gene của người bố là IᴬIᴼAa và kiểu gene của người mẹ là IᴮIᴼAa.",
        level: "H",
        answer: true,
        explanation: "Vì đứa con đầu lòng có nhóm máu O (IᴼIᴼ) và bị bạch tạng (aa) nên mỗi người bố và mẹ đều phải truyền cho con giao tử Iᴼ và a."
      },
      {
        label: "c",
        text: "Xác suất để cặp vợ chồng này sinh đứa con tiếp theo có nhóm máu AB và bị bệnh bạch tạng là 1/8.",
        level: "H",
        answer: false,
        explanation: "Ta có P(máu AB: IᴬIᴮ) = 1/4 và P(bạch tạng: aa) = 1/4. Vậy xác suất kết hợp là 1/4 × 1/4 = 1/16 (không phải 1/8)."
      },
      {
        label: "d",
        text: "Xác suất để cặp vợ chồng này sinh đứa con tiếp theo là con trai, có nhóm máu O và da bình thường không mang allele gây bệnh (kiểu gene IᴼIᴼAA) là 1/32.",
        level: "VD",
        answer: true,
        explanation: "Xác suất sinh con trai = 1/2; xác suất nhóm máu O (IᴼIᴼ) = 1/4; xác suất da bình thường không mang allele bệnh (AA) = 1/4. Tích xác suất = 1/2 × 1/4 × 1/4 = 1/32."
      }
    ]
  }
];
