/** Every rule names one of these. `read` is the day we opened the page and checked the figures. */
export type Source = { title: string; cite?: string; url: string; read: string; dated: string };
const read = "2026-12-31";
export const sources = {
  va_page: { title: "Veterans burial allowance and transportation benefits", cite: "va.gov", url: "https://www.va.gov/burials-memorials/veterans-burial-allowance/", read, dated: "updated October 30, 2026" },
  va_claim: { title: "Claims for burial benefits", cite: "38 CFR 3.1703", url: "https://www.govinfo.gov/content/pkg/CFR-2025-title38-vol1/pdf/CFR-2025-title38-vol1-sec3-1703.pdf", read, dated: "July 1, 2025 edition" },
  va_plot: { title: "Plot or interment allowances", cite: "38 CFR 3.1707", url: "https://www.govinfo.gov/content/pkg/CFR-2025-title38-vol1/pdf/CFR-2025-title38-vol1-sec3-1707.pdf", read, dated: "July 1, 2025 edition" },
  va_transport: { title: "Transportation expenses for burial", cite: "38 CFR 3.1709", url: "https://www.govinfo.gov/content/pkg/CFR-2025-title38-vol1/pdf/CFR-2025-title38-vol1-sec3-1709.pdf", read, dated: "July 1, 2025 edition" },
  va_other: { title: "Effect of contributions by government and others", cite: "38 CFR 3.1711", url: "https://www.govinfo.gov/content/pkg/CFR-2025-title38-vol1/pdf/CFR-2025-title38-vol1-sec3-1711.pdf", read, dated: "July 1, 2025 edition" },
  ssa_who: { title: "Who gets the lump-sum death payment", cite: "20 CFR 404.390 to 404.392", url: "https://www.govinfo.gov/content/pkg/CFR-2025-title20-vol2/pdf/CFR-2025-title20-vol2-sec404-391.pdf", read, dated: "April 1, 2025 edition" },
  ssa_child: { title: "Lump-sum death payment when there is no widow or widower", cite: "20 CFR 404.392", url: "https://www.govinfo.gov/content/pkg/CFR-2025-title20-vol2/pdf/CFR-2025-title20-vol2-sec404-392.pdf", read, dated: "April 1, 2025 edition" },
  wi_manual: { title: "Wisconsin Funeral and Cemetery Aids Program Manual", cite: "P-10097, release 22-01", url: "https://www.dhs.wisconsin.gov/publications/p10097-22-01.pdf", read, dated: "May 2022, current" },
  wi_brochure: { title: "Wisconsin Funeral and Cemetery Aids Program, brochure for families", cite: "P-03123", url: "https://www.dhs.wisconsin.gov/publications/p03123.pdf", read: "2027-01-01", dated: "October 2021" },
  wi_page: { title: "Wisconsin Funeral and Cemetery Aids Program", cite: "dhs.wisconsin.gov", url: "https://www.dhs.wisconsin.gov/em/wfcap.htm", read, dated: "revised August 20, 2026" },
  in_manual: { title: "Indiana policy manual, chapter 4800, Burial Assistance", cite: "sections 4800 to 4825", url: "https://www.in.gov/dA/9db99bdb62/Medicaid_PM_4800.pdf?language_id=1", read, dated: "on in.gov on the day we read it" },
  in_page: { title: "Burial Assistance Program", cite: "in.gov", url: "https://www.in.gov/fssa/dfr/burial-assistance-program/", read: "2027-01-01", dated: "on in.gov on the day we read it" },
  in_guide: { title: "Indiana Burial Assistance Program, information for providers", cite: "#6319", url: "https://www.in.gov/fssa/dfr/files/6319-DFRBurialAssistance.pdf", read, dated: "August 2024" },
  co_act: { title: "Colorado Senate Bill 26-110", cite: "C.R.S. 26-2-129 as amended", url: "https://leg.colorado.gov/bill_files/113766/download", read, dated: "in force August 12, 2026" },
  co_law: { title: "Funeral and final disposition expenses", cite: "C.R.S. 26-2-129", url: "https://colorado.public.law/statutes/crs_26-2-129", read, dated: "text before the 2026 change" },
  co_county: { title: "Burial Assistance, Pueblo County", cite: "pueblo.org", url: "https://county.pueblo.org/human-services/burial-assistance", read, dated: "on the county site on the day we read it" },
  ssi_limit: { title: "Limits on resources", cite: "20 CFR 416.1205", url: "https://www.govinfo.gov/content/pkg/CFR-2025-title20-vol2/pdf/CFR-2025-title20-vol2-sec416-1205.pdf", read, dated: "April 1, 2025 edition" },
  pa_amount: { title: "Department payment", cite: "55 Pa. Code 283.21", url: "https://www.law.cornell.edu/regulations/pennsylvania/55-Pa-Code-SS-283-21", read, dated: "adopted October 30, 2009, in force" },
  pa_counts: { title: "Resources", cite: "55 Pa. Code 283.22", url: "https://www.law.cornell.edu/regulations/pennsylvania/55-Pa-Code-SS-283-22", read, dated: "in force" },
  pa_date: { title: "Date of request for payment", cite: "55 Pa. Code 283.7", url: "https://www.law.cornell.edu/regulations/pennsylvania/55-Pa-Code-SS-283-7", read, dated: "in force" },
  pa_page: { title: "Medicaid burial and cremation services", cite: "pa.gov", url: "https://www.pa.gov/services/dhs/register-as-a-medicaid-burial-and-cremation-services-provider", read, dated: "on pa.gov on the day we read it" },
  ma_rule: { title: "Payment of funeral and final disposition expenses", cite: "106 CMR 705.710", url: "https://www.law.cornell.edu/regulations/massachusetts/106-CMR-705-710", read, dated: "amended March 9, 2018" },
  ma_who: { title: "Eligibility for funeral and final disposition expenses", cite: "106 CMR 705.700", url: "https://www.law.cornell.edu/regulations/massachusetts/106-CMR-705-700", read, dated: "amended March 9, 2018" },
  ma_form: { title: "Application for Funeral and Final Disposition Benefit", cite: "F&FD-1", url: "https://www.masslegalservices.org/content/dta-application-funeral-and-final-disposition-benefit", read, dated: "revised May 2020" },
} satisfies Record<string, Source>;
export type SourceId = keyof typeof sources;
export const sourceOf = (id: string): Source => (sources as Record<string, Source>)[id];
