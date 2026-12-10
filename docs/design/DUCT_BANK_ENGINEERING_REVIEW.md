# Duct bank — engineering fact sheet and review list

Status: draft for a qualified engineer or estimator to check. Nothing here is approved engineering. Date of the source check: 2026-12-10.

"Me" in this file is the AI assistant session that prepared the figures and the lesson, not a person.

How each statement was checked:
- **opened by me** — I extracted and read the page text of the document.
- **reported** — found by the research pass (a separate agent that opened the documents); I did not re-open it.
- **computed** — arithmetic from opened or reported values.
- **general knowledge** — not verified against a document today.

## 1. What the example figure is based on

The figures follow one published drawing so that the picture is real: **BC Hydro ES54 H2-02 R5 (Oct 2018), Concrete Encasement, 4 Inch Duct**.

| Value | Used in the model | Source | Check |
|---|---|---|---|
| Centre-to-centre spacing | 160 mm | ES54 H2-02 R5 | opened by me |
| Envelope width, 2 / 3 / 4 ducts wide | 430 / 590 / 750 mm (590 used) | ES54 H2-02 R5 | opened by me |
| Edge to first duct centre | 135 mm | ES54 H2-02 R5 | opened by me |
| Minimum duct separation | 50 mm | ES54 H2-02 R5 note 2 | opened by me |
| Envelope height, 2 high | 430 mm | 2 × 135 + 160 | computed |
| Concrete cover on outer ducts | 81.5 mm | 135 − 107 ÷ 2 | computed |
| Duct outside diameter, 4 in DB2 | 107 mm | ES54 S0-05 R2 Table 1 (106.85–107.30) | reported |
| Duct wall | 2.7 mm | ES54 S0-05 R2 Table 1 | reported |
| Burial depth to top of ducts, roadway | 1000 mm | ES54 H0-02 R9 Table 1 | reported |
| Warning tape above the bank | 300 mm | ES54 H0-02 R9 note 4 | reported |
| Base under the bank | 150 mm | ES54 H1-01 R8 Figs 4, 5 | reported |
| Mandrel, 100 mm duct | 91 mm minimum | ES54 H0-02 R9 Table 4 | opened by me |
| Pulling twine | #8 polypropylene | ES54 H0-02 R9 note 11 | opened by me |
| Spacer interval, 5 in banks | 3.0 m maximum | ES54 H2-03.02 note 5 | opened by me |
| Ducts secured against flotation | required | ES54 H2-03.02 note 3 | opened by me |
| Working space beside the bank | 150 mm | none | illustrative |
| Pavement 100 mm, granular base 250 mm | — | none; belongs to the road authority | illustrative |
| Spacer interval as drawn | 1500 mm | none | illustrative |
| Spacer and coupling shapes | generic | none | illustrative |

Source PDF: https://app.bchydro.com/content/dam/BCHydro/customer-portal/documents/distribution/standards/ds-ES54-section-h.pdf

The BC Hydro pages carry the notice that they are for work with or for BC Hydro. The figures in this repository are new drawings; no BC Hydro drawing is reproduced.

## 2. Where owners disagree (all reported, except where marked)

| Topic | Values |
|---|---|
| Cover | 600 mm (Toronto Transportation), 760 (Hydro Ottawa), 800 (Toronto Hydro), 900 (FortisBC), 900–1000 (BC Hydro), 1000–1200 (Greater Sudbury), 1100–1300 (EPCOR) |
| Cover datum | top of duct (BC Hydro); top of envelope (Hydro Ottawa, Toronto Hydro) |
| Concrete | BC Hydro 25 MPa class with an upper limit as well; Hydro Ottawa and FortisBC 20 MPa minimum |
| Spacer interval | 1.5 m (Hydro Ottawa), 3.0 m (BC Hydro 5 in, opened by me), 1.7 or 2.4 m (Royal), 5–7 ft (IPEX) |
| Duct gap | 50 mm, never under 45 (BC Hydro); 40 mm (Hydro Ottawa) |
| Reinforcement and forms | Hydro Ottawa: 10M rods and two-sided forms; BC Hydro: reinforcement only by engineered design, earth-cast allowed |
| Anti-flotation | required by BC Hydro and Hydro Ottawa; one manufacturer brochure says usually unnecessary |
| Mandrel for 100 mm duct | 91 mm (BC Hydro), 89 mm (Hydro Ottawa), about 94 mm (Toronto Transportation, computed) |
| Pull line | twine, 9.5 mm rope, 11,000 N tape or 6 mm nylon |
| Flowable fill | counted as encasement (Toronto Transportation); weak backfill only (BC Hydro); banned over bare cable (EPCOR) |
| Warning tape | red (FortisBC), yellow (BC MoTT), orange (Surrey communications); position set from grade, from the duct, or "halfway" |
| Grid notation | BC Hydro "2x8" is drawn two rows high, eight wide; Hydro Ottawa "(3x3)", "(2X5)". No "4W2H" form was found in a Canadian document |

Full source list with URLs: see the research record at the end of this file.

## 3. Not opened — do not teach values from these

CSA C22.3 No. 7 (paywalled); CSA C22.1 Table 53 values (paywalled; only secondary descriptions seen); CSA C22.2 No. 211.1 (paywalled); OPSS.MUNI 603 base text and OPSD 2100 series; MMCD base section 26 56 01; Toronto Hydro 31-series standards; Hydro One, ENMAX, FortisAlberta, City of Vancouver, Telus/Bell/Rogers developer specifications.

## 4. Statements in the lesson and figures that need expert review

Each is worded cautiously in the product. A reviewer should confirm, correct or remove it.

1. "Heat is something designers check for a duct bank; it is not a benefit the bank adds." (thermal behaviour and ampacity)
2. "The concrete protects the ducts from the next excavator and holds them at the designed spacing." Supported for protection by ES54 H2-04 (opened by me); the spacing claim is general knowledge.
3. "Empty ducts float in wet concrete" and the tie-down drawn as a strap with ground anchors. The need is supported (ES54 H2-03.02); the method drawn is generic.
4. "The mandrel goes through after the work above is finished." FortisBC proofs after backfill (reported); BC Hydro when the duct is completed and the concrete set (opened by me). Timing differs by owner.
5. Warning tape "lies in the backfill above the bank". Position and colour differ by owner.
6. The base under the bank drawn as a 150 mm granular layer and called "bedding". Manufacturers describe a concrete foundation instead; some owners cast directly on firm ground.
7. A formed bank with 150 mm of backfill each side. Earth-cast banks are common; BC Hydro gives a +100 mm tolerance for them.
8. Staggered joints and spacers, and the "joint stagger" dimension in Fig. 3. The rule is supported (ES54 H0-02 note 9.6, reported: at least 150 mm); the distance drawn is illustrative.
9. "Graded to drain toward the manhole — where specified" (Fig. 3). Hydro Ottawa and Toronto Hydro give slopes (reported); not universal.
10. Bell-end and sleeve coupling details in Fig. 4, and "joint — made as the manufacturer directs". Solvent-cement versus push-fit and where each is allowed needs confirmation.
11. "Some owners measure burial depth to the top of the ducts, others to the top of the concrete envelope."
12. Estimating method: net concrete = (W × H − ducts) × length. This is estimating practice (general knowledge); no public Canadian payment clause was found that pays encasement by volume.
13. Payment note: "some contracts pay one price per metre of bank; others pay conduit per metre with trenching separate" (BC MoTT SS 635, Toronto TTS 803.100, Hydro Ottawa GCS0005 — reported).
14. Spacer count rule "run ÷ interval, round up, plus one".
15. Abbreviations shown as examples (`D.B.`, `C.E.`, `CONC. ENC.`, `SPCR`, `CPLG`, `P.S.`, `WARN. TAPE`, `GBC`, `B/F`). These are illustrative, not taken from a standard legend. Every screen says "check the legend".
16. Definitions of duct versus conduit ("utilities say duct; building electrical work says conduit"). Supported in part: FortisBC and Hydro Ottawa use the words interchangeably (reported).
17. Joint trench versus duct bank distinction. Supported by BC Hydro Section J and Hydro Ottawa (reported).
18. Russian, Ukrainian and Vietnamese term translations in `parts.json`. Need review by native speakers who work in the trade.
19. Trench walls drawn vertical with no shoring. Excavation safety rules (sloping, shoring, depth limits) are not taught and must not be inferred from the figure.
20. Not shown and therefore not taught: reinforcement, ground conductor, red-dyed concrete, marker plates at reduced depth, thermal backfill, separation from other utilities, frost considerations.

## 5. Research record (sources reported by the research pass)

| # | Document | URL |
|---|---|---|
| S1 | BC Hydro ES54 Section H (Duct) | https://app.bchydro.com/content/dam/BCHydro/customer-portal/documents/distribution/standards/ds-ES54-section-h.pdf |
| S2 | BC Hydro ES54 Section W | https://app.bchydro.com/content/dam/BCHydro/customer-portal/documents/distribution/standards/ds-ES54-section-w-construction-specifications.pdf |
| S3 | BC Hydro ES54 S0-05 R2 | https://app.bchydro.com/content/dam/BCHydro/customer-portal/documents/distribution/standards/ds-ES54-S0-05-general-notes-service-ducts-and-trenches.pdf |
| S5 | BC Hydro ES54 Section J | https://app.bchydro.com/content/dam/BCHydro/customer-portal/documents/distribution/standards/ds-ES54-section-j.pdf |
| S6 | FortisBC Doc. 1669 Rev 7 | https://www.cdn.fortisbc.com/libraries/docs/default-source/services-documents/specificationforinstallationofundergroundconduitsystems.pdf |
| S7 | Hydro Ottawa UDS0001 R12 | https://static.hydroottawa.com/documents/specifications/UDS0001.pdf |
| S8 | Hydro Ottawa GCS0005 R11 | https://static.hydroottawa.com/documents/specifications/GCS0005.pdf |
| S10 | Toronto Hydro, Requirements for Customer-Owned Structures Rev 7 | https://torontohydro.com/documents/20143/85785/conditions-of-service-reference-5a-requirements-design-construction-customer-structures.pdf/24e8bf35-8a39-133e-7f38-382e2d2954c0 |
| S11 | Toronto TTS 803.100 | https://www.toronto.ca/wp-content/uploads/2017/11/9145-ecs-specs-tcspecs-section-803-100-construction-spec-for-installation-of-ducts.pdf |
| S12 | Greater Sudbury GSSS 603 | https://www.greatersudbury.ca/sites/sudburyen/assets/File/Engineering/603-MUNI.pdf |
| S13 | EPCOR Design and Construction Standards Vol. 7 | https://www.epcor.com/content/dam/epcor/documents/supporting-documents/2026-power-design-standards-volume-7.pdf |
| S14 | BC MoTT Standard Specifications 2025 Vol. 2, Section 635 | https://www2.gov.bc.ca/assets/gov/driving-and-transportation/transportation-infrastructure/engineering-standards-and-guidelines/highway-specifications/volume_2_ss2025.pdf |
| S15 | City of Surrey Supplementary MMCD 2026 | https://www.surrey.ca/sites/default/files/media/documents/Final-SMMCD-2026.pdf |
| S16 | City of Burnaby Supplementary Specifications | https://www.burnaby.ca/sites/default/files/acquiadam/2026-07/Supplementary-Specifications.pdf |
| S17 | ESA Rule 12-012 Buried Wiring Info Sheet | https://esasafe.com/assets/files/esasafe/pdf/Forms/Buried-wiring-Info-Sheet-final.pdf |
| S20 | Royal Building Products DB2/ES2 duct guide | https://global-uploads.webflow.com/5ef366bebaaf8378ea655b58/5f59a0723450aad5f1bc1f7d_DB2%20Duct.pdf |
| S22 | Underground Devices Wunpeece spacer sheet | https://www.tvcinc.com/shared-downloads/wunpeece.pdf |

Revision dates of several documents were reported by the research pass; confirm the current revision before citing any of them in the product.
