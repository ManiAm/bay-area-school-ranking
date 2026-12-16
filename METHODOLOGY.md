# Ranking Methodology

This document explains how the Bay Area High School Explorer ranks schools, how our approach compares to major national ranking systems, and the rationale behind our metric choices.

**In brief:** We rank 183 Bay Area public and charter high schools using eleven metrics across five categories — academics, college and career readiness, discipline and attendance, teachers and resources, and graduation — all sourced from official California Department of Education (CDE) data. Each metric is converted to a peer percentile, weighted, and combined into an overall score. Users can adjust the weights in the app to match their own priorities.

---

## Our ranking model

Five categories, eleven metrics, all from official CDE data. Weights were tuned against external ranking systems (see [Weight tuning process](#weight-tuning-process)).

| Category | Weight | Metrics (sub-weights) | CDE source |
|---|---|---|---|
| **Academics** | 30% | Math proficiency (40%), English proficiency (40%), Science points (20%) | CAASPP grade 11 (math and ELA); CAST high school Science Indicator |
| **College & career readiness** | 25% | College/career prepared rate (60%), College enrollment within 12 months (40%) | College/Career Indicator (CCI); College-Going Rate dataset |
| **Discipline & attendance** | 20% | Chronic absenteeism (50%), Drug/alcohol suspensions 3-year (25%), Violent suspensions 3-year (25%) | Chronic Absenteeism dataset; Suspension dataset |
| **Teachers & resources** | 15% | Appropriately authorized teaching assignments (50%), Student-teacher ratio (50%) | Teaching Assignment Monitoring Outcome (TAMO) dataset; Student/Staff Ratio dataset |
| **Graduation** | 10% | Four-year adjusted cohort graduation rate (100%) | Adjusted Cohort Graduation Rate dataset |

**Acronym glossary:** CAASPP = California Assessment of Student Performance and Progress. CAST = California Science Test. CCI = College/Career Indicator. TAMO = Teaching Assignment Monitoring Outcome. FTE = full-time equivalent (a way to count teaching positions by hours rather than headcount).

### What the metrics measure

Each metric comes from a specific CDE dataset. This section clarifies what each one actually measures, since the names alone can be misleading.

- **Math and English proficiency** — the percentage of grade 11 students meeting or exceeding the state standard on the CAASPP exam.
- **Science points** — the high school CAST result. Students take this exam once in grades 10, 11, or 12. Unlike math and English, Science Points is a 0–100 transformed score, not a percentage of students meeting a proficiency threshold. This makes it not directly comparable to the other two academic metrics in raw terms (but percentile conversion puts them on the same scale).
- **College/career prepared rate** — the percentage of graduates meeting the state's CCI "Prepared" criteria, which include completing A–G coursework, CTE pathways, AP/IB exams, dual enrollment, or military/apprenticeship readiness. This is how our model indirectly captures AP/IB outcomes without using proprietary College Board data.
- **College enrollment** — the percentage of high school completers enrolling in a postsecondary institution within 12 months of completion. This data lags by two years (2023–24 for the current snapshot).
- **Chronic absenteeism** — the percentage of students absent 10% or more of instructional days. We use CDE's downloadable Chronic Absenteeism dataset, which covers all grades TK–12. (The California School Dashboard's chronic absenteeism *indicator* only covers TK–8, but the underlying dataset we use includes high school students.)
- **Suspension rates** — 3-year pooled rates computed from CDE's offense-specific suspension counts. The formula is: `(S₁ + S₂ + S₃) / (E₁ + E₂ + E₃) × 100`, where Sᵢ is the offense-specific suspension event count in year i, and Eᵢ is the cumulative enrollment in year i. These count **suspension events**, not distinct students suspended. We track drug/alcohol and violent incidents separately.
- **Appropriately authorized teaching assignments** — from the TAMO dataset, which measures teaching assignments in FTE units and evaluates whether teachers are properly authorized for those assignments. This is not the same as a simple credentialing rate.
- **Student-teacher ratio** — the number of students per teacher, from the Student/Staff Ratio dataset.
- **Four-year adjusted cohort graduation rate** — the percentage of students who graduate within four years. Five-year graduates (common in alternative programs) are not counted.

### How scores are calculated

1. **Peer percentile conversion.** Each metric is converted to a 0–100 percentile among all eligible schools that have data for that metric. The pool size varies by metric (see [Metric coverage](#metric-coverage) below). A school at the 80th percentile scored higher than 80% of its peers on that metric. When multiple schools share the same value, they all receive the midpoint percentile of their tied group. **Metrics where lower is better** (chronic absenteeism, suspension rates, student-teacher ratio) are reverse-ranked: the school with the *lowest* value receives the *highest* percentile.

2. **Category scores.** Within each category, metric percentiles are combined using the sub-weights shown in parentheses in the table above. For example, the Academics score for a school is: `(math percentile × 0.40) + (ELA percentile × 0.40) + (science percentile × 0.20)`.

3. **Overall score.** The five category scores are combined using the category weights. A school must have scores in **all five categories** to receive an overall rank. This means a school missing even one metric within a single-metric category (like graduation) loses that entire category and becomes unranked.

4. **Custom weights.** Users can adjust category weights in the app. The custom weights are normalized to sum to 100%, keeping the same eligible cohort. If all weights are set to zero, no scores are computed.

5. **Tie handling.** Overall scores are rounded to one decimal place. Schools with identical overall scores receive the same rank (called "competition ranking" — the standard approach used by most ranking systems). The next rank is skipped: if two schools tie at #5, the next school is #7.

Configuration is in [`config/ranking.yaml`](config/ranking.yaml).

### Eligible cohort

| Filter | Count | Reason |
|---|---|---|
| All schools in directory | 610 | Starting pool across nine Bay Area counties |
| − Private schools | −218 | No public accountability data reported to CDE |
| − Alternative/DASS programs | −100 | Serve different populations; not directly comparable |
| − Different grade span | −95 | Must offer grades 9–12 |
| = Eligible cohort | **197** | Traditional public and charter high schools |
| − Missing required metrics | −14 | Incomplete science, CCI, or college-going data |
| = **Ranked** | **183** | Complete data across all five categories |

All 610 schools appear on the map and are searchable. Only the 183 with complete data receive an overall rank.

### Metric coverage

Percentile pools are computed per metric among all eligible schools that have data. The pool sizes are:

| Metric | Eligible schools with data |
|---|---|
| Math proficiency | 194 |
| English proficiency | 194 |
| Science points | 188 |
| College/career prepared rate | 188 |
| College enrollment | 191 |
| Chronic absenteeism | 194 |
| Violent suspensions (3-year) | 193 |
| Drug/alcohol suspensions (3-year) | 193 |
| Four-year graduation rate | 194 |
| Appropriately authorized teaching assignments | 194 |
| Student-teacher ratio | 195 |

The 14 eligible schools that are unranked are missing data in at least one category (most commonly science or CCI), which prevents computing an overall score. Values suppressed by CDE for student privacy are treated as missing.

---

## How other ranking systems work

We researched the five most prominent high school ranking systems to understand what they measure, how they weight it, and where our model fits in the landscape.

### 1. U.S. News & World Report (2026–2027)

The most widely cited national ranking. Published annually since 2007. Approximately 27,000 public high schools are evaluated for eligibility, with around 18,000 ranked in the 2026–2027 edition. Developed in partnership with RTI International.

| Indicator | Weight | Data source |
|---|---|---|
| College Readiness (AP/IB participation **and** performance among 12th graders) | **30%** | College Board, IB Organization (not public per-school) |
| State Assessment Proficiency (math, reading, science combined) | 20% | State education departments (public) |
| State Assessment Performance (results vs. demographic expectations) | 20% | U.S. News regression model (difficult to independently reproduce) |
| Underserved Student Performance (Black, Hispanic, low-income vs. peers) | 10% | State assessments, disaggregated (public inputs, U.S. News calculation) |
| College Curriculum Breadth (success across multiple AP/IB subject areas) | 10% | College Board, IB Organization (not public per-school) |
| Graduation Rate (four-year) | 10% | CDE / NCES (public) |

**Strengths:** Large scale, long track record, considers equity.
**Limitations:** 40% of score (College Readiness + Curriculum Breadth) uses AP/IB data that is not publicly available per school. The demographic-expectation model (20%) is difficult to independently reproduce without the detailed implementation and underlying datasets. Places substantial emphasis on AP and IB examination participation and performance, which may underrepresent other forms of college and career preparation.

Source: [U.S. News methodology](https://www.usnews.com/education/best-high-schools/articles/how-us-news-calculated-the-rankings), [U.S. News 2026–2027 announcement](https://www.prnewswire.com/news-releases/us-news-reveals-2026-2027-best-high-schools-rankings-302853368.html)

### 2. Niche (2027 Best Public High Schools)

The most popular parent-facing ranking site. Combines government data with millions of student and parent survey responses.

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
- Each factor is standardized to a Z-score (a statistical measure of how far a value is from the average, in units of standard deviation), weighted, summed, then standardized again.
- Schools missing 50%+ of factor data (by weight) are excluded entirely.
- A Bayesian adjustment (a statistical technique that accounts for small sample sizes) is applied to survey data.
- SAT/ACT scores were **removed** from the 2026 College Prep ranking, which is a separate ranking from Best Public High Schools.
- Culture & Diversity measures racial and economic diversity and culture-related surveys — it is **not** an educational equity or academic performance gap measure.

**Strengths:** Broad scope, includes student and parent voice, considers school culture and extracurriculars.
**Limitations:** Survey data contributes to multiple factors (Parent/Student Experience plus survey components within Academics, Teachers, etc.) and is subjective, not reproducible, and may be biased toward schools with engaged online communities. The Academics grade (60%) bundles multiple government-data sub-metrics whose individual weights are not published. Note: Niche's separate **College Prep** ranking includes graduation rates and college-level coursework participation — do not conflate its methodology with the Best Public High Schools ranking described here.

Source: [Niche methodology](https://www.niche.com/k12/rankings/methodology/best-public-high-schools/)

### 3. GreatSchools (2026)

Embedded in Zillow, Redfin, and Realtor.com — enormously influential on home-buying decisions. Rates schools 1–10 rather than producing a ranked list.

| Themed Rating | Base weight | Components |
|---|---|---|
| Student/Academic Progress (growth) | **0.45** (initial) | State-reported student growth data, or proxy growth measure |
| Test Score Rating | **0.27** (initial) | State-standardized test proficiency (not limited to math and English) |
| College Readiness Rating | **0.27** (initial) | SAT/ACT scores, graduation rate, AP/IB/dual enrollment participation |

**Methodology notes:**
- The initial weights of 0.45 and 0.27 are **base weights, not guaranteed final percentages**. They are adjusted based on data availability, information quantity, and usefulness per school, then normalized so weights sum to 1.0. The stronger of Progress or Test Scores receives the larger initial weight.
- As of April 2026, growth and test scores are dynamically balanced so each school's strength is emphasized.
- College Readiness has three equally weighted components: exam performance, graduation rate, and advanced-course participation.
- GreatSchools also publishes subgroup-specific academic and college-readiness ratings, though these do not contribute to the overall 1–10 summary rating.

**Strengths:** Emphasizes student growth (research-supported as the best measure of school effectiveness). Dynamic weighting adapts to data availability.
**Limitations:** No discipline, attendance, or teacher quality metrics. The 1–10 scale compresses differences. Per-school ratings vary in reliability depending on available state data. Because weights are dynamic, two schools' ratings may not be directly comparable.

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
**Limitations:** Only measures test scores. No graduation rate, college readiness, teacher quality, attendance, or any other dimension.

Source: [SchoolDigger methodology](https://www.schooldigger.com/aboutrankingmethodology.aspx)

### 5. Jay Mathews Challenge Index (formerly published by The Washington Post)

A single-metric index published since 1998. Now maintained independently at [challengeindex.org](https://challengeindex.org). Intentionally measures access to rigor rather than outcomes. Includes both public and private schools.

| Factor | Weight | Data source |
|---|---|---|
| (AP + IB + Cambridge tests administered) ÷ (number of graduating seniors) | **100%** | College Board, IB, Cambridge (school-reported) |

**Methodology notes:**
- A school qualifies if its ratio reaches 1.00 (as many tests as graduates).
- All tests count, not just those taken by seniors.
- Pass rates are **not** considered — only whether tests were taken.
- Highly selective magnet/charter schools with unusually high SAT averages are excluded and placed on a separate "Public Elites" list.

**Strengths:** Simple, clear signal about whether a school offers rigorous coursework to a broad student body, not just the top track.
**Limitations:** Rewards test-taking volume rather than learning outcomes. A school where many students take AP exams but few pass will rank higher than one with a smaller, high-pass-rate AP program.

Source: [Jay Mathews Challenge Index](https://challengeindex.org) · [Washington Post explainer](https://www.washingtonpost.com/local/education/how-the-americas-most-challenging-high-schools-list-works/2017/05/03/e6483160-2919-11e7-a616-d7c8a68c1a66_story.html)

### 6. California School Dashboard (official state accountability)

Not a ranking system, but the official state accountability framework that produces the underlying data used by our model and others.

| State indicator | Grade levels | Metric |
|---|---|---|
| ELA | 3–8, 11 | Average Distance from Proficiency on CAASPP |
| Math | 3–8, 11 | Average Distance from Proficiency on CAASPP |
| Science | 5, 8, once in high school | Average Science Points (0–100 transformed score) |
| Chronic Absenteeism | **TK–8 only** | Percentage absent ≥10% of instructional days |
| Suspension Rate | TK–12 | Percentage with ≥1 full-day suspension |
| Graduation Rate | 9–12 | Combined 4-year and 5-year rate |
| College/Career | 9–12 | Percentage of graduates classified as "Prepared" |
| English Learner Progress | 1–12 | ELPAC assessment results |
| ELA Growth / Math Growth | 4–8 | Assessment-based academic growth |

**Key design:** Uses both **Status** (current level) and **Change** (year-over-year trend) to assign five color-coded performance levels (Blue → Red). This two-dimensional approach means a school with modest scores but strong improvement can earn the same color as a high-scoring school with flat growth. Not every indicator follows exactly the same status/change calculation. Teacher quality is **not** a Dashboard performance indicator — it is tracked separately through the TAMO dataset.

Source: [CDE Dashboard Technical Guide](https://www.cde.ca.gov/ta/ac/cm/dashboardtechguide.asp)

---

## Metric-by-metric comparison

Which metrics each system uses. For competitors: ✓ = explicitly included, ◐ = indirect/conditional/combined with other metrics, — = not included. For our model: the effective weight.

| Metric | U.S. News | Niche | GreatSchools | SchoolDigger | Challenge Index | CA Dashboard | **Ours** |
|---|---|---|---|---|---|---|---|
| Math proficiency | ✓ | ✓ | ✓ | ✓ | — | ✓ | 12% |
| ELA proficiency | ✓ | ✓ | ✓ | ✓ | — | ✓ | 12% |
| Science assessment | ✓ | ◐ | ◐ | ✓ | — | ✓ | 6% |
| AP/IB participation | ✓ | — | ✓ | — | ✓ | — | ◐ (via CCI) |
| AP/IB exam success | ✓ | — | — | — | — | — | ◐ (via CCI) |
| SAT/ACT scores | — | — | ✓ | — | — | — | — |
| College enrollment | — | ✓ | — | — | — | — | 10% |
| CCI (college/career prepared) | — | — | — | — | — | ✓ | 15% |
| Graduation rate | ✓ | ◐ | ✓ | — | — | ✓ | 10% |
| Chronic absenteeism | — | — | — | — | — | ✓ | 10% |
| Suspension rates | — | — | — | — | — | ✓ | 10% |
| Student growth | — | — | ✓ | — | — | ✓ | — |
| Equity / subgroup gap | ✓ | ✓ | ◐ | — | — | ✓ | — |
| Teacher & staffing metrics | — | ✓ | — | — | — | — | 15% |
| Parent/student surveys | — | ✓ | — | — | — | — | — |

**Reading the table:**
- Our model indirectly captures AP/IB outcomes through the CCI, which includes AP exam performance as one of several readiness pathways.
- U.S. News assigns 20% to state assessments collectively across math, reading, and science — the individual per-subject split is not published.
- Niche's graduation rate appears in its separate College Prep ranking, not the Best Public High Schools ranking shown here.

---

## What sets our model apart

### Metrics only we use

- **Chronic absenteeism** (10%) — no major ranking site includes this, despite strong research linking attendance to academic outcomes. The CA Dashboard tracks it as a core accountability indicator.
- **Suspension rates** (10%) — 3-year pooled drug/alcohol and violent suspension rates. No other ranking site uses discipline data, even though it is part of the official state accountability system.
- **CCI** (15% effective weight) — the state's own composite readiness measure. Because its eligibility pathways include AP/IB exams among other criteria (see [What the metrics measure](#what-the-metrics-measure)), our model captures AP/IB outcomes indirectly without relying on proprietary College Board data.

### Metrics we deliberately exclude

- **AP/IB participation and pass rates** — the single biggest weight in U.S. News (40%) and the sole metric in the Challenge Index. We exclude this because: (a) AP/IB exam data is not publicly available per-school from CDE, (b) our CCI metric already captures advanced coursework (see above), and (c) AP participation rates can be artificially inflated without improving actual learning outcomes.
- **Subjective surveys** — Niche incorporates survey data across multiple factors. We use only official government data for reproducibility.
- **Student growth** — GreatSchools weights this up to 45%. The CA Dashboard publishes growth indicators, but only for grades 4–8, which does not cover our grade 9–12 cohort.
- **Equity / subgroup performance gaps** — U.S. News (10%) and Niche (12.5%) both measure how underserved students perform relative to peers. CDE publishes disaggregated data that could support this in a future version.

### Design principles

1. **100% public data.** Every metric comes from official CDE releases. No surveys, no proprietary models, no licensed data. Anyone can verify our numbers against [DataQuest](https://dq.cde.ca.gov/dataquest/).
2. **Transparent weights.** The YAML configuration is in the repo. Users can adjust weights in the app to match their own priorities.
3. **Broad definition of quality.** Unlike rankings that measure only test scores (SchoolDigger) or only AP rigor (Challenge Index), our model spans academics, readiness, school climate, completion, and staffing.
4. **Peer percentiles, not raw scores.** Converting metrics to percentiles puts different units (percentages, ratios, points) on a common 0–100 scale and prevents any single metric from dominating due to its numerical range.

---

## Ranking comparison: selected schools across systems

The same elite schools appear across all Bay Area rankings, but the order differs because of methodology. After weight tuning (see below), our model correlates well with the consensus while maintaining its unique discipline and attendance angle.

**Important context:** These comparisons use different populations. U.S. News ranks are statewide (all California public high schools). Niche ranks are regional (Bay Area only). GreatSchools uses a 1–10 rating scale, not unique ranks — many schools share the same rating. External values were retrieved in December 2026 and may not reflect later updates.

| School | Our rank | U.S. News (CA statewide) | Niche (Bay Area) | GreatSchools (1–10) |
|---|---|---|---|---|
| Piedmont High | **#1** | #21 | #8 | 9/10 |
| Gilroy Early College | **#2** | #5 | — | — |
| Lynbrook High | **#3** | #9 | #11 | 10/10 |
| Monta Vista High | **#4** | #17 | #28 | 10/10 |
| Saratoga High | **#5** | #37 | #5 | 10/10 |
| Miramonte High | **#6** | #29 | #15 | 10/10 |
| Campolindo High | **#7** | #34 | #6 | 10/10 |
| Palo Alto High | **#9** | — | #2 | 9/10 |
| Gunn High | **#10** | #23 | #3 | 9/10 |
| Mission San Jose High | **#19** | #10 | — | 10/10 |
| Lowell High | **#22** | #18 | #1 | 10/10 |

*This table shows 11 selected schools from our top 25, chosen because they appear in multiple external rankings for comparison. The full rankings of all 183 schools are available in the app.*

**Why Mission San Jose and Lowell rank lower here:** Both are academically elite with strong AP programs. U.S. News gives 40% weight to AP/IB data, while we capture AP outcomes only indirectly through CCI. Our model also weighs discipline and attendance at 20%, which can lower the score for schools with higher chronic absenteeism. For example, Lowell's 18.1% chronic absenteeism puts it at the 51st percentile — average among ranked schools — while its academic metrics are near the top. Their category-level scores explain the rank positioning better than any single factor.

**Why Piedmont ranks #1:** Strong academics **plus** exceptional discipline and attendance metrics (4.2% absenteeism, zero drug suspensions). Our model rewards well-rounded performance across all five categories, not just test scores.

### Weight tuning process

We tested 540 weight configurations across the five categories and measured Spearman rank correlation (a standard statistical measure of how well two rankings agree, from −1 to +1) with U.S. News (California statewide), Niche (Bay Area), and SchoolDigger (California statewide) rankings.

**What we tested:**
- 540 distinct weight vectors, varying each category weight in steps of 5 percentage points while maintaining sum = 100%.
- For each configuration, we re-computed percentiles, category scores, and overall ranks for all 183 schools.
- Spearman correlation was computed against each external system using only schools that appear in both our set and the external ranking (~15–25 overlapping schools per system, depending on data availability).
- Ties were handled by assigning the average of the tied ranks (standard Spearman tie correction).
- Schools missing from an external ranking were excluded from that correlation, not assigned a default rank.

**Key finding:** Graduation rate at 15% over-amplified tiny differences because the metric is severely compressed (median 95.9% among ranked schools, with a 2 percentage-point difference spanning ~30 percentile positions). Every top-performing configuration had graduation at 8–10%, consistent with the industry norm (U.S. News: 10%; GreatSchools: graduation is one of three equally weighted components within a ~27% base-weight category).

**What changed:** We swapped graduation (15% → 10%) and teachers (10% → 15%). This improved average Spearman correlation across the three external systems while preserving our differentiated model. The change lifted under-ranked elite schools (Lowell +6 rank positions, Mission San Jose +2, Gunn +2) without disrupting the top 5.

**Important limitation:** Optimizing correlation with existing ranking systems does not necessarily produce a more accurate measure of school quality — existing rankings are not ground truth. The revised weights should be understood as: *improved agreement with selected external rankings while reducing the influence of small differences in highly compressed graduation rates.* We have not yet tested whether these weights remain stable across different academic years.

---

## Important caveats

### Performance vs. effectiveness

**This model measures observed school performance, not school effectiveness (value added).** A school may have exceptional test scores because it enrolls already high-performing students from well-resourced families. Another school may generate substantial academic improvement while still having lower overall proficiency rates. Without student-level growth data for grades 9–12, we cannot distinguish between these situations. Parents should consider a school's demographic context alongside its ranking.

### Percentile compression

Peer percentiles can exaggerate small raw differences when a metric is tightly clustered. This is most acute for graduation rates (median 95.9% among ranked schools), but it applies to any compressed metric. For example, a 2 percentage-point difference in graduation rate (98% vs. 96%) can produce a 30-point percentile gap, contributing ~3 points to the overall composite score. Potential mitigations for a future version include applying thresholds, blending absolute and percentile scores, or further reducing weights for compressed metrics.

### Correlated metrics

The eleven metrics are treated as independent contributions, but several measure overlapping outcomes. Math and English proficiency contribute to CCI readiness. CCI and college enrollment are likely correlated. Academic proficiency and graduation rates may also be associated. Chronic absenteeism and graduation rates are linked. This creates some degree of double-counting. A future version could compute a correlation matrix across all eleven metrics to identify and adjust for redundancy.

### Data-specific caveats

- **Suspension rates** measure reported suspension events, not actual safety or drug use prevalence. Schools with stricter reporting policies may appear to have higher rates.
- **Science points** uses a different scale than math and English proficiency, so the raw values are not directly comparable across academic metrics (percentile conversion normalizes this).
- **Teaching metrics** do not directly measure teaching effectiveness. The student-teacher ratio is not the same as average class size.
- **Private schools** are not ranked because they do not report comparable data to CDE.

### Model limitations

- These rankings represent **this model only**. They are not official CDE rankings, school endorsements, or recommendations.
- The default weights reflect our model's priorities rather than scientifically established measures of school quality. Users can customize weights in the app.
- Weight tuning was performed against external rankings from a single academic year. The selected weights have not been validated across multiple years.
- Percentile pool sizes vary by metric (see [Metric coverage](#metric-coverage) above). Overall ranks are based on the 183 schools with complete data across all five categories.
- Values suppressed by CDE for student privacy are treated as missing, which may systematically affect small schools.

---

## Potential future enhancements

Based on our cross-system analysis, the following additions would strengthen the model:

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
- [Jay Mathews Challenge Index](https://challengeindex.org) · [Washington Post explainer](https://www.washingtonpost.com/local/education/how-the-americas-most-challenging-high-schools-list-works/2017/05/03/e6483160-2919-11e7-a616-d7c8a68c1a66_story.html)
- [California School Dashboard](https://www.caschooldashboard.org/) · [technical guide](https://www.cde.ca.gov/ta/ac/cm/dashboardtechguide.asp)
- [CDE DataQuest](https://dq.cde.ca.gov/dataquest/) — verify any metric we use
