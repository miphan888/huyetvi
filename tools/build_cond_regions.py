# -*- coding: utf-8 -*-
"""Gan moi trieu chung / benh vao MOT vung co the (de chon tranh minh hoa).

Khong suy ra tu huyet chinh (vi du dau dau: huyet chinh la Hop Coc o ban tay
-> sai vung). Bang duoi day soat tay theo ten/boi canh benh.
"""
import io
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

TC = {
    'dau-dau': 'dau-mat', 'day-bung-kho-tieu-an-kem': 'nguc-bung', 'dau-lung-dau-that-lung': 'lung',
    'buon-non-non': 'nguc-bung', 'ho-viem-phe-quan-viem-phoi': 'nguc-bung', 'dau-bung': 'nguc-bung',
    'dau-nguc-hoi-hop-tim-dap-nhanh': 'nguc-bung', 'liet-nua-nguoi-trung-phong': 'tay-truoc',
    'tieu-chay-ly': 'nguc-bung', 'dau-co-vai-gay': 'dinh-dau', 'chong-mat-hoa-mat': 'dau-mat',
    'kho-tho-hen-suyen': 'nguc-bung', 'dong-kinh-co-giat': 'dau-mat', 'roi-loan-kinh-nguyet-vo-kinh': 'nguc-bung',
    'tieu-kho-bi-tieu': 'nguc-bung', 'u-tai-giam-thinh-luc': 'dau-mat',
    'dau-hong-viem-hong-viem-amidan': 'dau-mat', 'sot': 'dau-mat', 'dau-mat-viem-ket-mac': 'dau-mat',
    'phu': 'chan-truoc', 'dau-than-kinh-lien-suon-mang-suon': 'nguc-bung', 'liet-mat': 'dau-mat',
    'dau-da-day-viem-da-day': 'nguc-bung', 'nghet-mui-viem-mui-viem-xoang': 'dau-mat',
    'dau-rang-viem-loi-viem-mieng': 'dau-mat', 'doi-ha-khi-hu': 'nguc-bung', 'te-bi': 'tay-truoc',
    'cuong-dien-y-van': 'dau-mat', 'tao-bon': 'nguc-bung', 'chay-mau-mui': 'dau-mat',
    'di-tinh-liet-duong': 'nguc-bung', 'vang-da-viem-gan-viem-tui-mat': 'nguc-bung',
    'dau-than-kinh-toa': 'chan-truoc', 'dau-day-than-kinh-sinh-ba': 'dau-mat',
    'tri-sa-truc-trang': 'nguc-bung', 'cung-ham-sung-vung-ham': 'dau-mat', 'mat-ngu': 'dau-mat',
    'mat-y-thuc-y-van': 'dau-mat', 'dau-khuyu-tay': 'tay-truoc', 'dau-bung-kinh': 'nguc-bung',
    'nuy-chi-duoi-y-van': 'chan-truoc', 'suy-nhuoc-than-kinh-hay-quen': 'dau-mat', 'tang-huyet-ap': 'dau-mat',
    'viem-than': 'nguc-bung', 'dau-canh-tay': 'tay-truoc', 'dau-co-tay': 'tay-truoc', 'dau-goi': 'chan-truoc',
    'dai-dam': 'nguc-bung', 'sa-tu-cung': 'nguc-bung', 'dau-phong-y-van': 'chan-truoc',
    'may-day-cham': 'chan-truoc', 'nac': 'nguc-bung', 'dau-chan-ban-chan-got-chan': 'ban-chan',
    'chay-dai': 'nguc-bung', 'hiem-muon': 'nguc-bung', 'kho-mieng': 'dau-mat', 'quai-bi': 'dau-mat',
    'viem-tuyen-vu-it-sua': 'nguc-bung', 'dau-vung-hang': 'chan-truoc',
}

BENH = {
    'di-chung-nhoi-mau-nao': 'dau-mat', 'cam-mao': 'dau-mat', 'hoi-chung-tien-dinh': 'dau-mat',
    'tao-bon': 'nguc-bung', 'nhoi-mau-nao': 'dau-mat', 'benh-tri': 'nguc-bung', 'roi-loan-giac-ngu': 'dau-mat',
    'viem-khop-dang-thap': 'chan-truoc', 'bi-dai-co-nang': 'nguc-bung', 'hu-lao': 'nguc-bung',
    'xuat-huyet-nao': 'dau-mat', 'loang-xuong': 'chan-truoc', 'dai-dam': 'nguc-bung',
    'benh-phoi-tac-nghen-man-tinh-copd': 'nguc-bung', 'tang-huyet-ap-vo-can': 'dau-mat',
    'viem-da-day-va-ta-trang': 'nguc-bung', 'dau-cot-song-that-lung': 'lung',
    'hoi-chung-co-vai-canh-tay': 'tay-truoc', 'trao-nguoc-da-day-thuc-quan': 'nguc-bung',
    'benh-day-than-kinh-mat': 'dau-mat', 'thoai-hoa-khop-goi': 'chan-truoc',
    'viem-mui-van-mach-viem-mui-di-ung': 'dau-mat', 'phi-dai-lanh-tinh-tuyen-tien-liet': 'nguc-bung',
    'hoi-chung-ruot-kich-thich': 'nguc-bung', 'may-day': 'chan-truoc',
    'roi-loan-chuyen-hoa-lipoprotein-va-tinh-trang-tang-lipid-mau-khac': 'nguc-bung',
    'soi-tiet-nieu': 'nguc-bung',
}


def ids(p):
    s = io.open(os.path.join(ROOT, p), encoding='utf-8').read()
    return [x['id'] for x in json.loads(s[s.find('['):s.rfind(']') + 1])]


def main():
    tc_ids = ids('data/trieu-chung.js')
    benh_ids = ids('data/benh.js')
    miss = [i for i in tc_ids if i not in TC] + [i for i in benh_ids if i not in BENH]
    extra = [i for i in TC if i not in tc_ids] + [i for i in BENH if i not in benh_ids]
    if miss:
        print('THIEU:', miss)
    if extra:
        print('THUA:', extra)
    out = {'tc': {k: v for k, v in TC.items() if k in tc_ids},
           'benh': {k: v for k, v in BENH.items() if k in benh_ids}}
    p = os.path.join(ROOT, 'data', 'condregions.js')
    with io.open(p, 'w', encoding='utf-8') as f:
        f.write('window.HUYET_COND_REGION=')
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'), sort_keys=True)
        f.write(';\n')
    print('ghi %s · tc %d, benh %d' % (p, len(out['tc']), len(out['benh'])))


if __name__ == '__main__':
    main()
