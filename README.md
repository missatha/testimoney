# Testimoney

**Synthetic-Population Consumer Response Simulation for MSME Marketing Decisions**

A prototype for *Innovation in AIction 2026*. Testimoney tests marketing materials against a synthetic consumer population built from Indonesian demographic data. Supported materials are product photos, captions, prices, flyers, packaging designs and short videos. The results are then turned into marketing decision recommendations.

- Demo: https://testimoney.vercel.app/
- Video: [YouTube](LINK_YOUTUBE)

## Team

| Name | Role |
|---|---|
| Mega Rosita, S.Tr.Kom. | Project Lead · Simulation model, system logic, and validation |
| Wanodya Estithama, S.Tr.Kom. ([@missatha](https://github.com/missatha)) | Application development, UI/UX, and creative design |

## 1. Background

The Ministry of MSMEs reports that about 25 million of Indonesia's 64.2 million MSMEs have entered the e-commerce ecosystem (Ministry of MSMEs, 2025). Sellers decide on photos, captions, prices, and packaging largely by intuition, and they only learn whether a choice works after it reaches the real market. By then, the cost of a wrong choice has already been paid in production capital, unsold stock, time, and missed shopping moments.

Three conditions keep this cycle going:

1. **Biased feedback.** Before launch, sellers usually ask friends and family, whose opinions do not represent actual buyers.
2. **Testing only in the real market.** There is no step between "decide" and "launch" where a choice can be tested without consequences.
3. **Inaccessible market research.** Surveys and focus group discussions take weeks and are costly, which puts them out of reach for most small businesses.

Testimoney adds that missing step: a simulated market in which content, prices, and strategies are tested before they reach real buyers.

## 2. Objectives

1. Provide fast, low-cost testing of marketing materials and prices before they reach the real market.
2. Represent the heterogeneity of Indonesian consumers across regions, age groups, and income levels.
3. Turn test results into actionable recommendations on materials, price, target segments, and ad budget allocation.

## 3. Methodology

### 3.1 Synthetic population construction

A panel of size *N* (200–5,000) is allocated to region × age-group cells with weights:

$$w_{r,a} = P_r \cdot s_a \cdot i_r \cdot o_a$$

The terms are defined as follows:

- $P_r$ is the population of region *r* (BPS).
- $s_a$ is the share of age group *a* (BPS).
- $i_r$ is the internet penetration rate of region *r* (APJII).
- $o_a$ is the online shopping intensity factor for age group *a*.

Integer allocation uses the largest remainder method. Individual attributes (sex, province, city, income level, occupation) are drawn by weighted random sampling with a fixed seed, so results are reproducible. Each region's income composition is adjusted by the ratio of its per-capita expenditure to the national average.

### 3.2 Why a sample instead of the whole population

Testimoney does not simulate all of Indonesia's roughly 280 million people. Like national surveys, it uses a representative sample. Each synthetic consumer stands for a weighted share of the population in their region × age cell.

The sampling error for a proportion is $e = z\sqrt{p(1-p)/n}$ (Lohr, 2021). At 95% confidence and $p = 0.5$:

| Panel size | Margin of error |
|---|---|
| 200 | ±6.9% |
| 1,000 (default) | ±3.1% |
| 5,000 | ±1.4% |

Beyond a few thousand respondents, precision improves very little while computation and language-model costs keep rising. The default of 1,000 is a balance between precision and speed, and users can raise it to 5,000.

### 3.3 Evaluation by multimodal language models

The panel is grouped into region × age-group clusters, with at most 28 clusters. For each cluster, a multimodal language model (Claude, GPT, or Gemini) receives four inputs:

- the cluster's aggregate profile
- the shopping-moment context
- all material variants, including images and extracted video frames
- a sample of cluster members

The model returns:

- the choice distribution across variants
- the conditional purchase probability
- the main reasons behind the choices
- each individual's reasoning chain (*see → weigh → decide*)

Using language models as synthetic respondents follows evidence that properly conditioned models can reproduce response distributions of human subgroups (Argyle et al., 2023), consumer price sensitivity and willingness to pay (Brand et al., 2023), and individual survey answers (Park et al., 2024). Evaluating per cluster keeps the number of model calls low while preserving variation between segments.

### 3.4 Choice model for scenario analysis

Scenario analysis (price, competitors, crises, seasons) uses a multinomial logit discrete choice model:

$$P(j \mid k) = \frac{\exp(\lambda U_{jk})}{\sum_{m \in C} \exp(\lambda U_{mk}) + \exp(\lambda U_{0k})}$$

(Train, 2009). The terms are defined as follows:

- $U_{jk}$ is the utility of offer *j* for cluster *k*. It is a function of material attributes, price relative to daily expenditure, elasticity against a reference price, income composition, and shopping moment.
- $U_{0k}$ is the utility of not buying.
- $\lambda$ is a scale parameter.

Model output is calibrated to the language-model evaluation through a factor $\kappa = \hat{b}_{\text{LLM}} / \hat{b}_{\text{model}}$ on the winning variant. Thousands of scenarios can then be evaluated consistently without repeated language-model calls.

### 3.5 Uncertainty estimation

Uncertainty is estimated with a bootstrap of 300 replicates (Efron & Hastie, 2016). The panel is resampled with replacement. Two statistics are reported: the share of replicates that produce the same winner, and the 90% interval of the winning variant's purchase rate.

### 3.6 Word-of-mouth diffusion

The 30-day launch projection uses an expected-value diffusion model based on the innovation diffusion framework (Bass, 2004). The model has three assumptions:

- New buyers become promoters with a probability that depends on their age group.
- Each promoter stays active for three days with a fixed contact reach.
- Referral conversion is higher than ad conversion.

The viral factor is reported as $K = p \cdot c \cdot d \cdot q$. Here *p* is the probability of becoming a promoter, *c* is contacts per day, *d* is active duration, and *q* is referral conversion.

## 4. System Architecture

| Layer | Components | Status |
|---|---|---|
| Data Intelligence | BPS (2026 population, Susenas expenditure, E-Commerce Statistics) and APJII (2025 internet penetration) | Available |
| Trend Radar | Shopping-moment calendar and trend vs viral-spike classifier | Available; automatic trend feeds in development |
| Consumer Digital Twin | Synthetic population across 7 regions, 38 provinces | Available |
| Market Simulation | Material and packaging testing, dynamic pricing, competition, diffusion, regional, crisis, seasonal demand | Available |
| Decision Engine | Critic Agent, Autopilot, and Product-Market Fit Finder | Available |

## 5. Features

| No. | Feature | Function | Location in app |
|---|---|---|---|
| 1 | Consumer Digital Twin | Synthetic population of Indonesian consumers (BPS, APJII) | Crowd, Arena |
| 2 | Trend Radar | Trend vs viral-spike classification from search-interest data, plus a shopping-moment calendar | Strategy Lab → Trend Radar |
| 3 | Competitor War Simulator | Choice share against a competitor under price-cut, discount, and bundling scenarios | Strategy Lab → Competitor War |
| 4 | Dynamic Pricing Simulator | Demand and profit curves, accounting for COGS, marketplace fees, promotion costs, and break-even | Strategy Lab → Dynamic Pricing |
| 5 | Cultural & Regional Intelligence | Per-region drivers measured from the simulation and BPS/APJII indicators, with region-specific messaging | Strategy Lab → Regional |
| 6 | Viral & Word-of-Mouth Simulator | Referral diffusion and viral factor *K* | Strategy Lab → Viral & Launch |
| 7 | Marketing Strategy Autopilot | Segment, price, content, channel, and per-region budget recommendations | Strategy Lab → Autopilot |
| 8 | Product-Market Fit Finder | Ranks region × age segments by purchase rate | Strategy Lab → Autopilot |
| 9 | Launch Simulator | 30-day sales projection from ads, influencers, and referrals | Strategy Lab → Viral & Launch |
| 10 | Seasonal Demand Simulator | Change in purchase intent at upcoming moments vs today | Strategy Lab → Trend Radar |
| 11 | Crisis Simulator | Impact of price increases, negative reviews, stock-outs, and higher shipping costs | Strategy Lab → Crisis |
| 12 | Packaging Intelligence | Packaging shelf test on the panel, thumbnail legibility preview, and label compliance checklist (BPOM Regulation No. 31/2018) | Arena, Strategy Lab → Packaging |

Supporting modules: **Arena** (multimodal testing of 2–3 variants with each shopper's decision), **Critic Agent** (critique, risky-claim detection, and an improved Version C for retesting), and a **bilingual UI** (English by default, Indonesian on toggle).

## 6. Implementation

| Component | Technology |
|---|---|
| Web app | Next.js 14, TypeScript |
| Language models | Claude, OpenAI, or Gemini through a swappable provider interface |
| Media processing | pdf.js (bundled locally) and in-browser video frame extraction |
| Map | 38 provinces (2023 boundaries, including the new Papua provinces) |
| Offline mode | The full flow runs without an internet connection or API keys |

```bash
npm install
cp .env.example .env.local   # LLM_PROVIDER: mock | anthropic | openai | gemini
npm run dev                  # http://localhost:3000
```

The live demo is deployed on Vercel. To deploy your own copy, import the repository in Vercel and set `LLM_PROVIDER` and the matching API key under **Settings → Environment Variables**. Keep API keys out of the repository.

```
app/          pages and API routes (simulate, summary, critic, ask)
components/   Arena, results, Strategy Lab, Crowd, and map UI
lib/          synthetic population, choice model, strategy, moments, claim detection, LLM integration
data/         demographic data and map geometry
scripts/      BPS data import helpers
design/       UI mockups (design canvas export)
```

## 7. Validation and Testing Plan

1. Seller interviews to validate the need and current practices for choosing materials and prices.
2. Backtesting: compare simulation results with real consumer surveys that use the same materials.
3. A pilot with 10 sellers: compare recommendations with actual sales data to calibrate model parameters.

## 8. Limitations

- Most demographic parameters in `data/regions.json` are still estimates. They will be updated with 2026 BPS tables via `npm run import:bps`.
- Simulation results are decision-support indicators, not sales forecasts.
- Regions with small sample sizes (Maluku, Papua) have higher uncertainty.
- Channel mapping per age group and cost per 1,000 impressions are initial assumptions that users can adjust.

## 9. Ethics and Privacy

Every consumer is a synthetic persona built from aggregate data. The system does not use personal data. Regional differences are modeled from measured indicators (population, expenditure, internet access), not from assumptions about ethnicity or culture.

## References

**Data and official documents**

- Asosiasi Penyelenggara Jasa Internet Indonesia. (2025). *Survei Penetrasi Internet dan Perilaku Penggunaan Internet Indonesia 2025* [Indonesia Internet Penetration and Usage Behavior Survey 2025]. https://survei.apjii.or.id/
- Badan Pusat Statistik. (2026). *Jumlah Penduduk Menurut Kelompok Umur dan Jenis Kelamin, 2026* [Population by Age Group and Sex, 2026] [Statistical table]. https://www.bps.go.id/
- Badan Pusat Statistik. (2026). *Pengeluaran untuk Konsumsi Penduduk Indonesia, Maret 2026* [Consumption Expenditure of Indonesia's Population, March 2026] (Susenas). https://www.bps.go.id/id/publication/2026/10/05/4e167126f0dc9e67c8e602b2/
- Badan Pusat Statistik. (2025). *Statistik E-Commerce 2024* [E-Commerce Statistics 2024] (Catalog No. 8101004). https://www.bps.go.id/id/publication/2025/11/28/647323224ecc656c2933571b/
- Kementerian Komunikasi dan Digital. (2026, May 22). *Siaran Pers: Kemkomdigi Tegas Dukung Pelindungan UMKM Lokal dari Kebijakan Sepihak Platform Digital* [Press release on protecting local MSMEs from unilateral digital platform policies]. https://infopublik.id/kategori/siaran-pers/971434/
- Kementerian Usaha Mikro, Kecil, dan Menengah. (2025, November). Official statement by the Deputy for Small Enterprises on 25 million MSMEs in the e-commerce ecosystem.
- Anas, A. (2023). *Batas administrasi Indonesia: 38 provinsi* [Indonesian administrative boundaries, 38 provinces] [Dataset]. https://github.com/Alf-Anas/batas-administrasi-indonesia
- Badan Pusat Statistik. (2025). *Survei Penduduk Antar Sensus (SUPAS) 2025*. https://www.bps.go.id/

**Methodology**

- Argyle, L. P., Busby, E. C., Fulda, N., Gubler, J. R., Rytting, C., & Wingate, D. (2023). Out of one, many: Using language models to simulate human samples. *Political Analysis, 31*(3), 337–351. https://doi.org/10.1017/pan.2023.2
- Brand, J., Israeli, A., & Ngwe, D. (2023, rev. 2026). *Using LLMs for market research* (Harvard Business School Working Paper No. 23-062). https://papers.ssrn.com/abstract=4395751
- Park, J. S., Zou, C. Q., Shaw, A., Hill, B. M., Cai, C., Morris, M. R., Willer, R., Liang, P., & Bernstein, M. S. (2024). *Generative agent simulations of 1,000 people*. arXiv:2411.10109. https://doi.org/10.48550/arXiv.2411.10109
- Train, K. E. (2009). *Discrete Choice Methods with Simulation* (2nd ed.). Cambridge University Press.
- Efron, B., & Hastie, T. (2016). *Computer Age Statistical Inference*. Cambridge University Press.
- Lohr, S. L. (2021). *Sampling: Design and Analysis* (3rd ed.). CRC Press.
- Bass, F. M. (2004). Comments on "A new product growth for model consumer durables." *Management Science, 50*(12 Suppl.), 1833–1840.
