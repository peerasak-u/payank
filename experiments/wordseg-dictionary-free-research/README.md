# Payank: รอบ dictionary-free หลัง T23 (31 ธันวาคม 2026)

## ผลลัพธ์
| รุ่น | OpenThai Word F1 | Boundary F1 | Runtime bytes | ข้อสรุป |
|---|---:|---:|---:|---|
| T23 Multi-Expert exact V2 | 80.6789% | 90.6522% | 1,227,328 | คะแนนรวมสูงสุดเดิม |
| T24 strict | 80.6658% | 90.6354% | 1,226,518 | ถอดรายการตัวย่อ เปลี่ยนเป็น logistic shape classifier |
| T25 strict contrast | 80.6304% | 90.6169% | 1,252,981 | ถอดรายการทั้งหมด; ลด false merges ด้วย contrastive training |

ทุก official score คำนวณบน standalone JS 40,073 ข้อความ / 7 ชุด หลัง freeze. ตรวจ exact normalized และ contained official-row overlap ได้ศูนย์ (T25 ตรวจเพิ่ม 964 contrast train/fit rows). ไม่ใช้ benchmark สอนหรือเลือกพารามิเตอร์. รุ่น T25 ต่างจาก T23 เพียง -0.0484 จุด มีพื้นที่เหลือ 187,019 bytes จากเพดาน floppy 1,440,000.

วัดเร็วบน cloud CPU0 เดียวกัน, Node processes ใหม่ 3 รอบ, รอบละ 7 warmed repeats (100 ประโยค 7,146 อักษร ไม่รวมโหลด):
- T24 28.299 ms vs T23 27.931 ms.
- T25 28.515 ms vs T23 27.109 ms.
ตัวเลขข้ามรอบขึ้นกับสภาพเครื่อง; ไม่ใช่ผล Mac.

## Dictionary audit
- T23 มี spelling prior 64 รายการ และ adjacent-spelling prior 96 คู่ ซึ่งถูก import แต่ปิดจริงที่ `lexicon:false, context:false`. ไม่ได้ใช้ในการตัดคำ.
- มีรายการตัวย่อ active 30 รายการใน post-processing.
- T24/T25 แทนสอง module แรกด้วย stub ไม่มีข้อมูล และแทนรายการตัวย่อด้วย classifier ที่ดูเฉพาะรูปแบบอักษร/จุด/บริบทใกล้เคียง.
- โมเดลยังใช้ hashed character/syllable features. ไม่มี explicit word dictionary ไม่ได้แปลว่าไม่จำ pattern หรือรู้ความหมาย.

## ตัวย่อ: generalization และ false merges
T24 ฝึก logistic classifier จาก 12,958 candidates / 2,095 positive ที่สกัดจาก pinned T22 train-only; เลือก threshold บน fit 165 ประโยค. Held 174 macro 90.30→90.50% แต่ stress test ใหม่แสดงความเสี่ยง: ตัวย่อสมมติไม่พบในข้อความฝึก 12 identities × 3 บริบท (36 cases), plus 18 punctuation lookalikes:
| รุ่น | unseen abbrev exact /36 | punctuation exact /18 | false merges |
|---|---:|---:|---:|
| T23 | 0 | 17 | 0 |
| T24 | 27 | 6 | 12 |
| T25 (หลัง freeze) | 25 | 15 | 3 |

T25 สร้าง contrastive data จากข้อความ training-only ที่เติมจุดท้ายประโยคและ invented abbreviations. กัน family แยก train 802, fit 162, held 168. 3,056 admitted synthetic training span candidates, 192 positive, lexical identity ไม่เป็น feature. เลือก MLP16/threshold 0.3 ตาม stress fit balance ภายใต้ independent general fit floor. กลุ่ม held ใหม่:
| รุ่น | ตัวย่อใหม่ /66 | แยกจุดธรรมดา /102 |
|---|---:|---:|
| T23 | 0 | 102 |
| T24 | 43 | 54 |
| T25 | 38 | 99 |
ยังไม่แก้ทั้งหมด แต่ลด false merge อย่างชัดเจน. เป็น authored stress ไม่ใช่ human gold และข้อจำกัดบริบทมีจริง. รุ่น T25 เหมาะเป็น strict research alternative ไม่ได้แทน T23 อัตโนมัติ.

## คอขวด: คำที่ไม่เคยพบ
ใช้ 174 independent held rows; นับ exact span recall ของ Thai tokens ตั้งแต่ 3 UTF-16 units เทียบกับ pinned training strings 39,976 (hard + pseudo). ไม่ใช่ benchmark และไม่ได้ใช้เพื่อ train.
| สถานะใน pinned corpus | correct / occurrences | exact word recall |
|---|---:|---:|
| ปรากฏเป็น gold token | 1218/1294 | 94.13% |
| พบเป็น substring แต่ไม่เคยเป็น gold token | 6/46 | 13.04% |
| ไม่พบในข้อความ | 10/31 | 32.26% |

ควบคุมความยาวอย่างหยาบ 6+ ตัวอักษร: seen 361/406 (88.92%), substring-only 5/45 (11.11%), absent 7/27 (25.93%). กลุ่ม unseen เล็กและยาวกว่า จึงยังไม่ใช่ estimate ตัวแทนภาษาไทยทั้งหมด; pinned corpus เป็น superset ของ actual model exposure. แต่ช่องว่างบอกว่าคะแนนรวมยังถูกขับเคลื่อนด้วย lexical familiarity. การเพิ่มรายการคำไม่แก้เป้าหมายนี้.

## Idea ที่ทดลองแล้วและไม่ promote
ทุก arm เลือกบน fit เท่านั้น และ held ใช้รายงานการตรวจสอบ; ไม่รัน official สำหรับ arm ที่ไม่ผ่าน.
| เทคนิค | Fit word F1 (macro) | Held word F1 (macro) | เทียบ baseline 87.85 / 90.30 |
|---|---:|---:|---|
| Confidence-profile + word-length six-tag MLP | 88.52 | 89.71 | fit ดีขึ้น แต่ held ตัดขาดมากขึ้น |
| Length-consistency segmental DP | 87.94 | 90.26 | ไม่คุ้มความซับซ้อน |
| Grammar lattice posterior + length tags | 88.19 | 89.21 | เพิ่ม ambiguity features แต่ held ลด |
| Raw bidirectional char LM feature pilot | 88.60 (random encoder control ชนะ fit) | 89.64 | pretrain ไม่ชนะ control; ไม่ promote |
| Shape + distant-context sparse expert, rare token weighting | 87.89 | 88.87 | lexical-free residual ไม่ดีพอ |

Raw LM pilot 750,000 directional positions from pinned T22 text, no cut labels in pretrain, 9,045 parameters, 5 epochs train NLL 3.4111→2.8460. Downstream matched random encoder, fixed 32-hidden classifiers. ไม่พบหลักฐานว่า LM ขนาดนี้ช่วยในรูปแบบ residual; ไม่ใช่ข้อสรุปว่า language-model pretraining ใช้ไม่ได้ทุกแบบ.

## ทางที่ควรลงทุนต่อ
1. **Lexical-family held-out**: กันทั้งคำ รากคำ variants และชื่อที่สะกดใกล้กันออกจากทุกแหล่งฝึกก่อนทดสอบ; แยก unseen exact-span recall กับ seen. ทดสอบทั้งชื่อเฉพาะ คำประสม และกรณีรูปคำเดียวกันต้องตัดต่างกันตามบริบท.
2. **Contrastive context training ที่ชั้น encoder**: สอนให้บริบทซ้าย/ขวาเปลี่ยนคำตอบ ไม่ใช่เพิ่ม word-specific memorization. ใช้ครอบครัวชุดฝึกใหม่ที่ตรวจ independent annotation convention แล้ว. ใช้ matched masking/dropout ที่ระดับ local lexical identity; เทียบ backbone ที่ฝึกใหม่ด้วย data/compute เท่ากัน ไม่ใช่ต่อ residual หลังโมเดลเดิมที่จำ training ได้มาก.
3. **Multi-criteria annotation learning**: ชุดข้อมูลหลายแหล่งใช้นิยามคำไม่ตรงกัน. แยก annotation head ตาม convention ตอนฝึก แล้ว distill ไปยังนิยาม word segmentation ที่ต้องการ; ไม่ใช้ benchmark label เป็น teacher.
4. **Offline teacher จาก bidirectional character LM หรือ span/POS cues**: ทดสอบ encoder-level pretraining (ต่างจาก residual pilot ที่ล้มเหลว) ด้วยการควบคุม seed/data/compute; ทิ้ง auxiliary heads ก่อน deploy ถ้าช่วย. ไม่เพิ่ม runtime dictionary.

แหล่งงานวิจัยโดยตรง:
- [Syllable-based Neural Thai Word Segmentation (COLING 2020)](https://aclanthology.org/2020.coling-main.407/) — character/syllable cues และ length-sensitive tagsets.
- [Segmenting Natural Language Sentences via Lexical Unit Analysis (EMNLP 2021)](https://aclanthology.org/2021.findings-emnlp.18/) — span-based DP.
- [Advancing Multi-Criteria Chinese Word Segmentation Through Criterion Classification and Denoising (ACL 2023)](https://aclanthology.org/2023.acl-long.356/) — annotation criteria และ OOV tradeoff; เป็นแรงบันดาลใจ ไม่ใช่หลักฐานผลบนภาษาไทย.
- [Improving Multi-Criteria Chinese Word Segmentation through Learning Sentence Representation (Findings EMNLP 2023)](https://aclanthology.org/2023.findings-emnlp.850/) — context-aware training เพื่อลดการพึ่งคำที่มีใน vocabulary.

T23 ยังเป็น score champion; T24 และ T25 เป็น frozen research candidates ที่แยกเก็บบน experimental branch นี้ ไม่ได้แตะ main. 85% ยังไม่ถึง.
