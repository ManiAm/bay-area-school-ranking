# Ranking Methodology

This document explains how the Bay Area High School Explorer ranks schools, how our approach compares to major national ranking systems, and the rationale behind our metric choices.

## Our ranking model

Five categories, eleven metrics, all sourced from official California Department of Education (CDE) data. Weights were tuned against external ranking systems (see [Weight tuning process](#weight-tuning-process)):

| Category | Weight | Metrics | CDE Source |
|---|---|---|---|
| **Academics** | 30% | Math proficiency (40%), English proficiency (40%), Science points (20%) | CAASPP grade 11 results |
| **College & career readiness** | 25% | College/career prepared rate (60%), College enrollment within 12 months (40%) | College/Career Indicator (CCI), college-going rate |
| **Discipline & attendance** | 20% | Chronic absenteeism (50%), Drug/alcohol suspensions 3-year (25%), Violent suspensions 3-year (25%) | CA School Dashboard |
| **Teachers & resources** | 15% | Credentialed teacher ratio (50%), Student-teacher ratio (50%) | Staff assignment data |
| **Graduation** | 10% | Four-year graduation rate (100%) | Adjusted Cohort Graduation Rate |

### How scores are calculated

1. **Peer percentile conversion.** Each metric is converted to a 0–100 percentile among eligible schools. A school at the 80th percentile scored higher than 80% of its peers on that metric. Ties share the midpoint rank.

2. **Category scores.** Within each category, metric percentiles are combined using the sub-weights shown in parentheses above. For example, the Academics score for a school is: `(math × 0.40) + (ela × 0.40) + (science × 0.20)`.

3. **Overall score.** The five category scores are combined using the category weights. A school must have scores in all five categories to receive an overall rank.

4. **Custom weights.** Users can adjust category weights in the app. The custom weights are normalized to sum to 100%, keeping the same eligible cohort.

Configuration is in [`config/ranking.yaml`](config/ranking.yaml).

### Eligible cohort

| Filter | Count | Reason |
|---|---|---|
| All schools in directory | 610 | Starting pool across nine Bay Area counties |
| − Private schools | −218 | No public accountability data reported to CDE |
| − Alternative/DASS programs | −100 | Serve different populations; not comparable |
| − Different grade span | −95 | Must offer grades 9–12 |
| = Eligible cohort | **197** | Traditional, non-virtual public/charter high schools |
| − Missing required metrics | −14 | Incomplete science, CCI, or college-going data |
| = **Ranked** | **183** | Complete data across all five categories |

All 610 schools appear on the map and are searchable. Only the 183 with complete data receive an overall rank.

---

## How other ranking systems work

We researched the five most prominent high school ranking systems to understand what they measure, how they weight it, and where our model fits in the landscape.

### 1. U.S. News & World Report (2026–2027)

The most widely cited national ranking. Published annually since 2007, covering ~27,000 public high schools. Developed in partnership with RTI International.

| Indicator | Weight | Data source |
|---|---|---|
| College Readiness (AP/IB participation + pass rate among 12th graders) | **30%** | College Board, IB Organization (not public per-school) |
| State Assessment Proficiency (math, reading, science) | 20% | State education departments (public) |
| State Assessment Performance (results vs. demographic expectations) | 20% | U.S. News regression model (not reproducible) |
| Underserved Student Performance (Black, Hispanic, low-income vs. peers) | 10% | State assessments, disaggregated (public inputs, U.S. News calculation) |
| College Curriculum Breadth (success across multiple AP/IB subject areas) | 10% | College Board, IB Organization (not public per-school) |
| Graduation Rate (four-year) | 10% | CDE / NCES (public) |

**Strengths:** Large scale, long track record, considers equity.
**Limitations:** 40% of score (College Readiness + Curriculum Breadth) uses AP/IB data that is not publicly available per school. The demographic-expectation model (20%) cannot be independently reproduced. Heavily rewards schools that push AP enrollment regardless of pass rates.

Source: [U.S. News methodology](https://www.usnews.com/education/best-high-schools/articles/how-us-news-calculated-the-rankings), [U.S. News 2026–2027 announcement](https://www.prnewswire.com/news-releases/us-news-reveals-2026-2027-best-high-schools-rankings-302853368.html)

### 2. Niche (2027 Best Public High Schools)

The most popular parent-facing ranking site. Combines government data with millions of student/parent survey responses.

| Factor | Weight | Data source |
|---|---|---|
| Academics (state test proficiency, college enrollment, academic surveys) | **60%** | State DOEs, NCES, Niche user surveys |
| Culture & Diversity (racial/economic diversity + culture surveys) | 12.5% | NCES, Niche user surveys |
| Parent/Student Overall Experience (survey, 1–5 scale) | 10% | Niche user surveys |
| Teachers (salary, absenteeism, test results, teacher surveys) | 10% | U.S. DOE, Niche user surveys |
| Clubs & Activities (expenses per student + surveys) | 2.5% | U.S. DOE, Niche user surveys |
| Resources & Facilities (expenses, staffing + surveys) | 2.5% | U.S. DOE, Niche user surveys |
| Sports (number of sports, participation + surveys) | 2.5% | U.S. DOE, Niche user surveys |

**Methodology notes:**
- Each factor is standardized to a Z-score, weighted, summed, then standardized again.
- Schools missing 50%+ of factor data (by weight) are excluded entirely.
- A Bayesian adjustment is applied to survey data to account for sample size differences.
- SAT/ACT scores were **removed** from the 2026 College Prep ranking.

**Strengths:** Broad scope, includes student/parent voice, considers school culture and extracurriculars.
**Limitations:** Survey data (~30% of total weight) is subjective, not reproducible, and biased toward schools with engaged online communities. Academics grade (60%) bundles multiple sub-metrics opaquely.

Source: [Niche methodology](https://www.niche.com/k12/rankings/methodology/best-public-high-schools/)

### 3. GreatSchools (2026)

Embedded in Zillow, Redfin, and Realtor.com — enormously influential on home-buying decisions. Rates schools 1–10 rather than producing a ranked list.

| Themed Rating | Base Weight | Components |
|---|---|---|
| Student/Academic Progress (growth) | **~45%** (if higher than Test Scores) | State-reported student growth data, or proxy growth measure |
| Test Score Rating | ~27% (or ~45% if higher than Progress) | State-standardized test proficiency |
| College Readiness Rating | ~27% | SAT/ACT scores, graduation rate, AP/IB/dual enrollment participation |

**Methodology notes:**
- The stronger of Progress or Test Scores gets the larger weight (~45%), the weaker gets ~27%.
- Information weights further adjust based on data quantity and variability per school.
- As of April 2026, growth and test scores are dynamically balanced so each school's strength is emphasized.
- College Readiness has three equally weighted components: exam performance, graduation rate, and advanced-course participation.
- Missing components are rebalanced so weights always sum to 1.0.

**Strengths:** Emphasizes student growth (research-supported as the best measure of school effectiveness). Dynamic weighting adapts to data availability.
**Limitations:** No discipline, attendance, or teacher quality metrics. The 1–10 scale compresses differences. Per-school ratings vary in reliability depending on available state data.

Source: [GreatSchools methodology](https://www.greatschools.org/gk/about/ratings-methodology/)

### 4. SchoolDigger

A purely data-driven ranking with no subjective inputs. Ranks schools within each state.

| Factor | Weight | Data source |
|---|---|---|
| Average Standard Score (Z-scored state test proficiency across all grades and subjects) | **100%** | State DOE published test results |

**Methodology notes:**
- For each test/grade/subject combination, the school's proficiency rate is converted to a Z-score relative to the state mean.
- Z-scores are mapped onto the standard normal distribution to produce a Standard Score.
- All Standard Scores are averaged to produce the school's final Average Standard Score.
- Schools are ranked from highest to lowest.
- District and city rankings are computed by averaging their schools' rank percentiles.

**Strengths:** Fully transparent, reproducible from public data, no survey bias.
**Limitations:** Only measures test scores. No graduation rate, college readiness, teacher quality, attendance, or any other dimension. A school with great test scores but a 60% graduation rate would still rank highly.

Source: [SchoolDigger methodology](https://www.schooldigger.com/aboutrankingmethodology.aspx)

### 5. Washington Post Challenge Index (Jay Mathews)

A single-metric index published since 1998. Intentionally provocative — measures access to rigor rather than outcomes.

| Factor | Weight | Data source |
|---|---|---|
| (AP + IB + Cambridge tests administered) ÷ (number of graduating seniors) | **100%** | College Board, IB, Cambridge (school-reported) |

**Methodology notes:**
- A school qualifies if its ratio reaches 1.00 (as many tests as graduates).
- All tests count, not just those taken by seniors.
- Pass rates are **not** considered — only whether tests were taken.
- Highly selective magnet/charter schools with unusually high SAT averages are excluded and placed on a separate "Public Elites" list.

**Strengths:** Simple, clear signal about whether a school offers rigorous coursework to a broad student body, not just the top track.
**Limitations:** Rewards test-taking volume, not learning. A school that forces every student to sit for two APs (and most fail) ranks higher than one with a targeted, high-pass-rate AP program.

Source: [Washington Post methodology](https://www.washingtonpost.com/local/education/how-the-americas-most-challenging-high-schools-list-works/2017/05/03/e6483160-2919-11e7-a616-d7c8a68c1a66_story.html)

### 6. California School Dashboard (Official State Accountability)

Not a ranking system, but the official state accountability framework that produces the underlying data used by our model and others.

| State Indicator | Grade Levels | Metric |
|---|---|---|
| ELA | 3–8, 11 | Average Distance from Proficiency on CAASPP |
| Math | 3–8, 11 | Average Distance from Proficiency on CAASPP |
| Science | 5, 8, 11 | CAST proficiency |
| Chronic Absenteeism | TK–8 | % absent ≥10% of instructional days |
| Suspension Rate | TK–12 | % with ≥1 full-day suspension |
| Graduation Rate | 9–12 | Combined 4-year + 5-year rate |
| College/Career | 9–12 | % of graduates classified as "Prepared" + graduation rates |
| English Learner Progress | 1–12 | ELPAC assessment results |
| ELA Growth / Math Growth | 4–8 | Multi-year assessment growth |

**Key design:** Uses both **Status** (current level) and **Change** (year-over-year trend) to assign five color-coded performance levels (Blue → Red). This two-dimensional approach means a school with modest scores but strong improvement can earn the same color as a high-scoring school with flat growth.

Source: [CDE Dashboard Technical Guide](https://www.cde.ca.gov/ta/ac/cm/dashboardtechguide.asp)

---

## Metric-by-metric comparison

Which metrics each system uses:

| Metric | U.S. News | Niche | GreatSchools | SchoolDigger | WaPo | CA Dashboard | **Ours** |
|---|---|---|---|---|---|---|---|
| Math proficiency | ✅ 20% | ✅ (in 60%) | ✅ 27–45% | ✅ 100% | — | ✅ | ✅ 12% |
| ELA proficiency | ✅ 20% | ✅ (in 60%) | ✅ 27–45% | ✅ 100% | — | ✅ | ✅ 12% |
| Science proficiency | ✅ (in 20%) | — | — | ✅ | — | ✅ | ✅ 6% |
| AP/IB participation | ✅ 30% | ✅ (in 60%) | ✅ (in 27%) | — | ✅ 100% | — | — |
| AP/IB pass rate | ✅ (in 30%) | — | — | — | — | — | — |
| SAT/ACT scores | — | — (removed) | ✅ (in 27%) | — | — | — | — |
| College enrollment | — | ✅ (in 60%) | — | — | — | — | ✅ 10% |
| CCI (college/career prepared) | — | — | — | — | — | ✅ | ✅ 15% |
| Graduation rate | ✅ 10% | ✅ (in 60%) | ✅ (in 27%) | — | — | ✅ | ✅ 10% |
| Chronic absenteeism | — | — | — | — | — | ✅ | ✅ 10% |
| Suspension rates | — | — | — | — | — | ✅ | ✅ 10% |
| Student growth | — | — | ✅ ~45% | — | — | ✅ | — |
| Equity / subgroup gap | ✅ 10% | ✅ 12.5% | — | — | — | ✅ | — |
| Teacher quality | — | ✅ 10% | — | — | — | — | ✅ 15% |
| Parent/student surveys | — | ✅ ~30% | — | — | — | — | — |

---

## What sets our model apart

### Metrics only we use

- **Chronic absenteeism** (10% of overall score) — no major ranking site includes this, despite strong research linking attendance to academic outcomes. The CA Dashboard tracks it as a core indicator.
- **Suspension rates** (10% of overall score) — 3-year pooled drug/alcohol and violent suspension rates. No other ranking site uses discipline data, even though it's part of the official state accountability system.
- **CDE College/Career Indicator** (15% effective weight) — the state's own composite measure of post-secondary readiness, incorporating A–G completion, CTE pathways, AP/IB, dual enrollment, and military/apprenticeship readiness. Other rankings use AP participation as a proxy; we use the actual state metric.

### Metrics we don't use

- **AP/IB participation and pass rates** — the single biggest weight in U.S. News (40%) and the sole metric in the Washington Post Challenge Index. We omit this because: (a) AP/IB exam data is not publicly available per-school from CDE, (b) the CCI already captures advanced coursework as one of its readiness pathways, and (c) AP participation rates can be artificially inflated without improving actual learning.
- **Subjective surveys** — Niche derives ~30% of its score from parent/student surveys. We use only official government data for reproducibility.
- **Student growth** — GreatSchools weights this up to 45%. The CA Dashboard now publishes growth indicators, but only for grades 4–8, which does not cover our grade 9–12 cohort.
- **Equity / subgroup performance gaps** — U.S. News (10%) and Niche (12.5%) both measure how underserved students perform relative to peers. CDE publishes disaggregated data that could support this in a future version.

### Design principles

1. **100% public data.** Every metric comes from official CDE releases. No surveys, no proprietary models, no licensed data. Anyone can verify our numbers against [DataQuest](https://dq.cde.ca.gov/dataquest/).
2. **Transparent weights.** The YAML configuration is in the repo. Users can adjust weights in the app to match their own priorities.
3. **Broad definition of quality.** Unlike rankings that measure only test scores (SchoolDigger) or only AP rigor (WaPo), our model spans academics, readiness, school climate, completion, and staffing.
4. **Peer percentiles, not raw scores.** Converting metrics to percentiles puts different units (percentages, ratios, points) on a common 0–100 scale and prevents any single metric from dominating due to its numerical range.

---

## Ranking comparison: our top 25 vs. other systems

The same elite schools appear across all Bay Area rankings, but the order differs because of methodology. After weight tuning (see below), our model correlates well with the consensus while maintaining its unique discipline/attendance angle.

| School | Our Rank | U.S. News CA | Niche BA | GreatSchools |
|---|---|---|---|---|
| Piedmont High | **#1** | #21 | #8 | 9/10 |
| Gilroy Early College | **#2** | #5 | — | — |
| Lynbrook High | **#3** | #9 | #11 | 10/10 |
| Monta Vista High | **#4** | #17 | #28 | 10/10 |
| Saratoga High | **#5** | #37 | #4 | 10/10 |
| Miramonte High | **#6** | #29 | #15 | 10/10 |
| Campolindo High | **#7** | #34 | #7 | 10/10 |
| Palo Alto High | **#9** | — | #3 | 9/10 |
| Gunn High | **#10** | #23 | #2 | 9/10 |
| Mission San Jose High | **#19** | #10 | — | 10/10 |
| Lowell High | **#22** | #18 | #1 | 10/10 |

**Why Mission San Jose and Lowell rank lower here:** Both are academically elite with massive AP programs. U.S. News gives 40% weight to AP/IB data — we give 0%. Our model also weighs discipline and attendance at 20%, which can lower the score for large, high-pressure schools with higher chronic absenteeism. Lowell's 18.1% chronic absenteeism puts it at the 51st percentile — average among ranked schools.

**Why Piedmont ranks #1:** Strong academics **plus** exceptional discipline/attendance metrics (4.2% absenteeism, zero drug suspensions). Our model rewards well-rounded performance, not just test scores.

### Weight tuning process

We tested 540 weight configurations and measured Spearman rank correlation with U.S. News, Niche, and SchoolDigger rankings. The key finding: **graduation rate at 15% over-amplified tiny differences** because the metric is severely compressed (median 95.9%, with 2 percentage points spanning 30 percentile positions). Every top-performing configuration had graduation at 8–10%, matching the industry consensus (U.S. News: 10%, GreatSchools: ~10%).

We swapped graduation (15→10%) and teachers (10→15%) to align with the evidence while preserving our differentiated model. This lifted under-ranked elite schools (Lowell +6, Mission San Jose +2, Gunn +2) without disrupting the top 5.

---

## Important caveats

- **Suspension rates** measure reported disciplinary actions, not actual safety or drug use prevalence. Schools with stricter reporting policies may appear to have higher rates.
- **Academic scores** are grade 11 CAASPP proficiency tests, not individual student growth. A school that takes low-performing students and dramatically improves them will not be rewarded if final proficiency remains below peers.
- **Graduation rate** is the four-year cohort rate. Five-year graduates (common in alternative programs) are not counted.
- **College enrollment** data lags by two years (2023–24 for the current snapshot).
- **Private schools** are not ranked because they do not report comparable data to CDE.
- These rankings represent **this model only**. They are not official CDE rankings, school endorsements, or recommendations.

---

## Potential future enhancements

Based on our cross-site analysis, the following additions would strengthen the model:

| Enhancement | Available from CDE? | Rationale |
|---|---|---|
| **Equity / subgroup performance** | Yes (disaggregated CAASPP, graduation, CCI by ethnicity, income, EL status) | Used by U.S. News (10%) and Niche (12.5%). Would measure whether a school serves all students well, not just the average. |
| **AP/IB participation rate** | Partially (via Civil Rights Data Collection, not annual CDE release) | Used by every major ranking except SchoolDigger. Even a small weight (5–8%) would bridge the biggest gap with U.S. News. |
| **Student growth** | Partially (CA Dashboard has ELA/Math Growth for grades 4–8 only) | GreatSchools weights this up to 45%. Research supports growth as the best single measure of school effectiveness. Would require grade 11 growth data, which CA does not yet publish. |
| **Year-over-year trend** | Yes (prior-year metrics in Dashboard) | The CA Dashboard uses status + change to assign performance levels. Adding a trend component would reward improving schools. |

---

## References

- [U.S. News 2026–2027 Best High Schools](https://www.usnews.com/education/best-high-schools) · [methodology](https://www.usnews.com/education/best-high-schools/articles/how-us-news-calculated-the-rankings)
- [Niche 2027 Best Public High Schools](https://www.niche.com/k12/search/best-public-high-schools/) · [methodology](https://www.niche.com/k12/rankings/methodology/best-public-high-schools/)
- [GreatSchools ratings](https://www.greatschools.org/) · [methodology](https://www.greatschools.org/gk/about/ratings-methodology/)
- [SchoolDigger rankings](https://www.schooldigger.com/) · [methodology](https://www.schooldigger.com/aboutrankingmethodology.aspx)
- [Washington Post Challenge Index](https://www.washingtonpost.com/local/education/how-the-americas-most-challenging-high-schools-list-works/2017/05/03/e6483160-2919-11e7-a616-d7c8a68c1a66_story.html)
- [California School Dashboard](https://www.caschooldashboard.org/) · [technical guide](https://www.cde.ca.gov/ta/ac/cm/dashboardtechguide.asp)
- [CDE DataQuest](https://dq.cde.ca.gov/dataquest/) — verify any metric we use
- [HighSchoolTrends.org](https://highschooltrends.org/methodology) — independent analysis of U.S. News methodology reproducibility
