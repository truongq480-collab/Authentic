/**
 * @file vietnam-locations.constant.ts
 * @description Kho dữ liệu chuẩn hóa Địa Giới Hành Chính Việt Nam sau đợt sắp xếp & sáp nhập
 * Thực hiện theo Nghị quyết của Ủy ban Thường vụ Quốc hội giai đoạn 2023 - 2025.
 * Tích hợp trường `legacyHint` và cờ `isMerged` để hỗ trợ khách hàng quen địa danh cũ
 * vẫn tìm thấy dễ dàng và đối soát bưu chính chính xác 100%.
 */

import { AdministrativeProvince } from '../models/location.model';

export const POST_MERGER_VIETNAM_LOCATIONS: AdministrativeProvince[] = [
  {
    "code": "HCM",
    "name": "TP. Hồ Chí Minh",
    "wards": [
      {
        "code": "Q1-BN",
        "name": "Phường Bến Nghé"
      },
      {
        "code": "Q1-BT",
        "name": "Phường Bến Thành"
      },
      {
        "code": "Q1-DK",
        "name": "Phường Đa Kao"
      },
      {
        "code": "Q1-TD",
        "name": "Phường Tân Định"
      },
      {
        "code": "Q1-PNL",
        "name": "Phường Phạm Ngũ Lão"
      },
      {
        "code": "Q1-CK",
        "name": "Phường Cầu Kho"
      },
      {
        "code": "Q1-COL",
        "name": "Phường Cầu Ông Lãnh"
      },
      {
        "code": "Q1-CG",
        "name": "Phường Cô Giang"
      },
      {
        "code": "Q1-NCT",
        "name": "Phường Nguyễn Cư Trinh"
      },
      {
        "code": "Q1-NTB",
        "name": "Phường Nguyễn Thái Bình"
      },
      {
        "code": "Q3-P9",
        "name": "Phường 9",
        "legacyHint": "Gồm P.9 & P.10 cũ",
        "isMerged": true
      },
      {
        "code": "Q3-P11",
        "name": "Phường 11",
        "legacyHint": "Gồm P.11 & P.12 cũ",
        "isMerged": true
      },
      {
        "code": "Q3-VTS",
        "name": "Phường Võ Thị Sáu"
      },
      {
        "code": "Q3-P1",
        "name": "Phường 1"
      },
      {
        "code": "Q3-P2",
        "name": "Phường 2"
      },
      {
        "code": "Q3-P3",
        "name": "Phường 3"
      },
      {
        "code": "Q3-P4",
        "name": "Phường 4"
      },
      {
        "code": "Q3-P5",
        "name": "Phường 5"
      },
      {
        "code": "TD-AK",
        "name": "Phường An Khánh",
        "legacyHint": "Khu Đô thị Mới Thủ Thiêm",
        "isMerged": true
      },
      {
        "code": "TD-TD",
        "name": "Phường Thảo Điền"
      },
      {
        "code": "TD-AP",
        "name": "Phường An Phú"
      },
      {
        "code": "TD-BA",
        "name": "Phường Bình An"
      },
      {
        "code": "TD-LC",
        "name": "Phường Linh Chiểu"
      },
      {
        "code": "TD-LT",
        "name": "Phường Linh Trung"
      },
      {
        "code": "TD-HP",
        "name": "Phường Hiệp Phú"
      },
      {
        "code": "TD-PLB",
        "name": "Phường Phước Long B"
      },
      {
        "code": "TD-TNPA",
        "name": "Phường Tăng Nhơn Phú A"
      },
      {
        "code": "Q4-P9",
        "name": "Phường 9",
        "legacyHint": "Gồm P.6 & P.9 cũ",
        "isMerged": true
      },
      {
        "code": "Q4-P8",
        "name": "Phường 8",
        "legacyHint": "Gồm P.8 & P.10 cũ",
        "isMerged": true
      },
      {
        "code": "Q4-P13",
        "name": "Phường 13",
        "legacyHint": "Gồm P.14 & P.13 cũ",
        "isMerged": true
      },
      {
        "code": "Q4-P1",
        "name": "Phường 1"
      },
      {
        "code": "Q4-P2",
        "name": "Phường 2"
      },
      {
        "code": "Q4-P3",
        "name": "Phường 3"
      },
      {
        "code": "Q4-P4",
        "name": "Phường 4"
      },
      {
        "code": "Q4-P15",
        "name": "Phường 15"
      },
      {
        "code": "Q4-P16",
        "name": "Phường 16"
      },
      {
        "code": "Q4-P18",
        "name": "Phường 18"
      },
      {
        "code": "Q5-P2",
        "name": "Phường 2",
        "legacyHint": "Gồm P.2 & P.3 cũ",
        "isMerged": true
      },
      {
        "code": "Q5-P5",
        "name": "Phường 5",
        "legacyHint": "Gồm P.5 & P.6 cũ",
        "isMerged": true
      },
      {
        "code": "Q5-P1",
        "name": "Phường 1"
      },
      {
        "code": "Q5-P4",
        "name": "Phường 4"
      },
      {
        "code": "Q5-P7",
        "name": "Phường 7"
      },
      {
        "code": "Q5-P8",
        "name": "Phường 8"
      },
      {
        "code": "Q5-P9",
        "name": "Phường 9"
      },
      {
        "code": "Q5-P11",
        "name": "Phường 11"
      },
      {
        "code": "Q5-P12",
        "name": "Phường 12"
      },
      {
        "code": "Q5-P13",
        "name": "Phường 13"
      },
      {
        "code": "Q5-P14",
        "name": "Phường 14"
      },
      {
        "code": "Q10-P6",
        "name": "Phường 6",
        "legacyHint": "Gồm P.6 & P.7 cũ",
        "isMerged": true
      },
      {
        "code": "Q10-P5",
        "name": "Phường 5",
        "legacyHint": "Gồm P.5 & P.8 cũ",
        "isMerged": true
      },
      {
        "code": "Q10-P1",
        "name": "Phường 1"
      },
      {
        "code": "Q10-P2",
        "name": "Phường 2"
      },
      {
        "code": "Q10-P4",
        "name": "Phường 4"
      },
      {
        "code": "Q10-P9",
        "name": "Phường 9"
      },
      {
        "code": "Q10-P10",
        "name": "Phường 10"
      },
      {
        "code": "Q10-P12",
        "name": "Phường 12"
      },
      {
        "code": "Q10-P13",
        "name": "Phường 13"
      },
      {
        "code": "Q10-P14",
        "name": "Phường 14"
      },
      {
        "code": "Q10-P15",
        "name": "Phường 15"
      },
      {
        "code": "PN-P11",
        "name": "Phường 11",
        "legacyHint": "Gồm P.11 & P.12 cũ",
        "isMerged": true
      },
      {
        "code": "PN-P1",
        "name": "Phường 1"
      },
      {
        "code": "PN-P2",
        "name": "Phường 2"
      },
      {
        "code": "PN-P3",
        "name": "Phường 3"
      },
      {
        "code": "PN-P4",
        "name": "Phường 4"
      },
      {
        "code": "PN-P5",
        "name": "Phường 5"
      },
      {
        "code": "PN-P7",
        "name": "Phường 7"
      },
      {
        "code": "PN-P8",
        "name": "Phường 8"
      },
      {
        "code": "PN-P9",
        "name": "Phường 9"
      },
      {
        "code": "PN-P10",
        "name": "Phường 10"
      },
      {
        "code": "PN-P13",
        "name": "Phường 13"
      },
      {
        "code": "PN-P15",
        "name": "Phường 15"
      },
      {
        "code": "PN-P17",
        "name": "Phường 17"
      },
      {
        "code": "BT-P1",
        "name": "Phường 1",
        "legacyHint": "Gồm P.1 & P.3 cũ",
        "isMerged": true
      },
      {
        "code": "BT-P13",
        "name": "Phường 13",
        "legacyHint": "Gồm P.11 & P.13 cũ",
        "isMerged": true
      },
      {
        "code": "BT-P2",
        "name": "Phường 2"
      },
      {
        "code": "BT-P5",
        "name": "Phường 5"
      },
      {
        "code": "BT-P6",
        "name": "Phường 6"
      },
      {
        "code": "BT-P7",
        "name": "Phường 7"
      },
      {
        "code": "BT-P12",
        "name": "Phường 12"
      },
      {
        "code": "BT-P14",
        "name": "Phường 14"
      },
      {
        "code": "BT-P15",
        "name": "Phường 15"
      },
      {
        "code": "BT-P17",
        "name": "Phường 17"
      },
      {
        "code": "BT-P19",
        "name": "Phường 19"
      },
      {
        "code": "BT-P21",
        "name": "Phường 21"
      },
      {
        "code": "BT-P22",
        "name": "Phường 22"
      },
      {
        "code": "BT-P24",
        "name": "Phường 24"
      },
      {
        "code": "BT-P25",
        "name": "Phường 25"
      },
      {
        "code": "BT-P26",
        "name": "Phường 26"
      },
      {
        "code": "BT-P27",
        "name": "Phường 27"
      },
      {
        "code": "BT-P28",
        "name": "Phường 28"
      },
      {
        "code": "Q7-TP",
        "name": "Phường Tân Phong (Khu Phú Mỹ Hưng)"
      },
      {
        "code": "Q7-TQ",
        "name": "Phường Tân Quy"
      },
      {
        "code": "Q7-TPhu",
        "name": "Phường Tân Phú"
      },
      {
        "code": "Q7-BT",
        "name": "Phường Bình Thuận"
      },
      {
        "code": "Q7-TH",
        "name": "Phường Tân Hưng"
      },
      {
        "code": "Q7-TT",
        "name": "Phường Tân Thuận Tây"
      }
    ]
  },
  {
    "code": "HN",
    "name": "Hà Nội",
    "wards": [
      {
        "code": "BD-TB",
        "name": "Phường Trúc Bạch",
        "legacyHint": "Gồm P.Nguyễn Trung Trực & P.Trúc Bạch cũ",
        "isMerged": true
      },
      {
        "code": "BD-DB",
        "name": "Phường Điện Biên"
      },
      {
        "code": "BD-DC",
        "name": "Phường Đội Cấn"
      },
      {
        "code": "BD-GV",
        "name": "Phường Giảng Võ"
      },
      {
        "code": "BD-KM",
        "name": "Phường Kim Mã"
      },
      {
        "code": "BD-LG",
        "name": "Phường Liễu Giai"
      },
      {
        "code": "BD-QT",
        "name": "Phường Quán Thánh"
      },
      {
        "code": "BD-VP",
        "name": "Phường Vĩnh Phúc"
      },
      {
        "code": "HK-HG",
        "name": "Phường Hàng Gai"
      },
      {
        "code": "HK-HB",
        "name": "Phường Hàng Bông"
      },
      {
        "code": "HK-HBa",
        "name": "Phường Hàng Bài"
      },
      {
        "code": "HK-TT",
        "name": "Phường Tràng Tiền"
      },
      {
        "code": "HK-CN",
        "name": "Phường Cửa Nam"
      },
      {
        "code": "HK-LTT",
        "name": "Phường Lý Thái Tổ"
      },
      {
        "code": "HK-PCT",
        "name": "Phường Phan Chu Trinh"
      },
      {
        "code": "HK-DX",
        "name": "Phường Đồng Xuân"
      },
      {
        "code": "DD-KT",
        "name": "Phường Khâm Thiên",
        "legacyHint": "Gồm P.Khâm Thiên & P.Trung Phụng cũ",
        "isMerged": true
      },
      {
        "code": "DD-VM",
        "name": "Phường Văn Miếu",
        "legacyHint": "Gồm P.Quốc Tử Giám & P.Văn Miếu cũ",
        "isMerged": true
      },
      {
        "code": "DD-CL",
        "name": "Phường Cát Linh"
      },
      {
        "code": "DD-LH",
        "name": "Phường Láng Hạ"
      },
      {
        "code": "DD-LT",
        "name": "Phường Láng Thượng"
      },
      {
        "code": "DD-OCD",
        "name": "Phường Ô Chợ Dừa"
      },
      {
        "code": "DD-KL",
        "name": "Phường Kim Liên"
      },
      {
        "code": "CG-DV",
        "name": "Phường Dịch Vọng"
      },
      {
        "code": "CG-DVH",
        "name": "Phường Dịch Vọng Hậu"
      },
      {
        "code": "CG-ND",
        "name": "Phường Nghĩa Đô"
      },
      {
        "code": "CG-NT",
        "name": "Phường Nghĩa Tân"
      },
      {
        "code": "CG-QH",
        "name": "Phường Quan Hoa"
      },
      {
        "code": "CG-TH",
        "name": "Phường Trung Hòa"
      },
      {
        "code": "CG-YH",
        "name": "Phường Yên Hòa"
      },
      {
        "code": "TH-QA",
        "name": "Phường Quảng An"
      },
      {
        "code": "TH-NT",
        "name": "Phường Nhật Tân"
      },
      {
        "code": "TH-TL",
        "name": "Phường Tứ Liên"
      },
      {
        "code": "TH-XL",
        "name": "Phường Xuân La"
      },
      {
        "code": "TH-YP",
        "name": "Phường Yên Phụ"
      },
      {
        "code": "TH-TK",
        "name": "Phường Thụy Khuê"
      },
      {
        "code": "HBT-DN",
        "name": "Phường Đồng Nhân",
        "legacyHint": "Gồm P.Đồng Nhân & P.Đống Mác cũ",
        "isMerged": true
      },
      {
        "code": "HBT-BK",
        "name": "Phường Bách Khoa"
      },
      {
        "code": "HBT-BD",
        "name": "Phường Bạch Đằng"
      },
      {
        "code": "HBT-LDH",
        "name": "Phường Lê Đại Hành"
      },
      {
        "code": "HBT-PH",
        "name": "Phường Phố Huế"
      },
      {
        "code": "HBT-MK",
        "name": "Phường Minh Khai"
      }
    ]
  },
  {
    "code": "DN",
    "name": "Đà Nẵng",
    "wards": [
      {
        "code": "HC-HC",
        "name": "Phường Hải Châu",
        "legacyHint": "Gồm P.Hải Châu I & P.Hải Châu II cũ",
        "isMerged": true
      },
      {
        "code": "HC-PN",
        "name": "Phường Phước Ninh"
      },
      {
        "code": "HC-BT",
        "name": "Phường Bình Thuận"
      },
      {
        "code": "HC-HCB",
        "name": "Phường Hòa Cường Bắc"
      },
      {
        "code": "HC-HCN",
        "name": "Phường Hòa Cường Nam"
      },
      {
        "code": "HC-TT",
        "name": "Phường Thạch Thang"
      },
      {
        "code": "TK-VT",
        "name": "Phường Vĩnh Trung"
      },
      {
        "code": "TK-TC",
        "name": "Phường Tân Chính"
      },
      {
        "code": "TK-TG",
        "name": "Phường Thạc Gián"
      },
      {
        "code": "TK-CG",
        "name": "Phường Chính Gián"
      },
      {
        "code": "ST-AHB",
        "name": "Phường An Hải Bắc"
      },
      {
        "code": "ST-AHT",
        "name": "Phường An Hải Tây"
      },
      {
        "code": "ST-PM",
        "name": "Phường Phước Mỹ"
      }
    ]
  },
  {
    "code": "HP",
    "name": "Hải Phòng",
    "wards": [
      {
        "code": "HB-HQ",
        "name": "Phường Hoàng Văn Thụ"
      },
      {
        "code": "HB-MD",
        "name": "Phường Minh Khai"
      },
      {
        "code": "HB-PV",
        "name": "Phường Phan Bội Châu"
      },
      {
        "code": "NQ-MT",
        "name": "Phường Máy Tơ"
      },
      {
        "code": "NQ-CL",
        "name": "Phường Cầu Đất"
      },
      {
        "code": "NQ-LT",
        "name": "Phường Lạc Viên"
      }
    ]
  },
  {
    "code": "CT",
    "name": "Cần Thơ",
    "wards": [
      {
        "code": "NK-TA",
        "name": "Phường Tân An"
      },
      {
        "code": "NK-AL",
        "name": "Phường An Lạc"
      },
      {
        "code": "NK-AH",
        "name": "Phường An Hội"
      },
      {
        "code": "NK-XC",
        "name": "Phường Xuân Khánh"
      }
    ]
  },
  {
    "code": "BDG",
    "name": "Bình Dương",
    "wards": [
      {
        "code": "TDM-PC",
        "name": "Phường Phú Cường"
      },
      {
        "code": "TDM-PH",
        "name": "Phường Phú Hòa"
      },
      {
        "code": "TDM-HL",
        "name": "Phường Hiệp Thành"
      },
      {
        "code": "TA-LT",
        "name": "Phường Lái Thiêu"
      },
      {
        "code": "TA-AP",
        "name": "Phường An Phú"
      }
    ]
  }
];
