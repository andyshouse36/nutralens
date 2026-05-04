# Neutralens – Product Requirements Document (PRD)

## 1. Overview

Neutralens is an AI-powered product intelligence platform that analyzes food and consumer goods beyond basic health scores. It integrates personalized health insights, real-world availability, pricing, and location-based discovery.

## 2. Core Value Proposition

* Personalized product scoring (not generic like Yuka)
* Real-world utility (price, location, availability)
* AI-driven explanations and recommendations
* Cross-platform product intelligence (food, supplements, cosmetics)



## phase 3. Core Features

### phase 3.1 Smart Scan (v1)

* Barcode scanning
* Image recognition (future)
* Manual search (required improvement over Yuka)

### phase 3.2 Product Intelligence Engine

For each product:

* Health score (dynamic, user-specific)
* Ingredient breakdown
* Additives risk scoring
* Nutritional analysis

### phase 3.3 Personalization Layer (KEY DIFFERENTIATOR)

User profile includes:

* Goals (fat loss, muscle gain, maintenance)
* Allergies (nuts, gluten, dairy)
* Diet type (keto, vegan, etc.)
* Sensitivities (gut health, inflammation)

Output:

* Personalized score (not universal)
* “Why this is good/bad FOR YOU”

---

### phase  3.4 Location + Availability (GAME CHANGER)

* Nearby stores carrying product
* Store-level availability (API integration or scraping)
* Map view
* Distance + travel time

---

### phase 3.5 Price Intelligence

* Real-time price comparison
* Cheapest nearby option
* Historical price tracking
* Alerts (“price dropped”)

---

### phase 3.6 Alternative Engine (Upgrade Yuka)

* Healthier alternatives
* Cheaper alternatives
* Closer alternatives
* Better-rated alternatives FOR USER PROFILE

---

### phase 3.7 AI Explainability Layer

* Explain ingredients in plain English
* Example:

  * “Carrageenan → may cause gut irritation in sensitive individuals”
* Risk contextualization (dose-aware in future versions)

---

### phase 3.8 No-Scan Mode (Critical)

* Search any product
* Browse categories
* Trending products
* “Best protein powder near me”

---

### phase 3.9 Community + Data Layer (Future)

* User reviews
* Product corrections
* Crowd-sourced database expansion

---

## phase 4. Data Sources

### phase 4.1 Initial (MVP)

* Firecrawl scraping (Yuka-style sites, OpenFoodFacts, retailer sites)
* Public nutrition APIs
* Retailer APIs (Walmart, Target, Whole Foods if available)

### phase 4.2 Future

* Direct retailer partnerships
* Manufacturer integrations
* User-submitted data

---

## phase 5. AI Architecture

### phase 5.1 Scoring Model

* Input:

  * Ingredients
  * Nutrition
  * Additives
  * User profile
* Output:

  * Personalized score (0–100)

### phase 5.2 LLM Layer

* Ingredient explanation
* Recommendation reasoning
* Natural language interface

---

## phase  6. UX Flow

### Scan Flow:

Scan → Product → Score → Personalized Insight → Alternatives → Nearby Stores → Price

### Search Flow:

Search → Product List → Filters (health, price, distance) → Select Product

---

### phase 7. Monetization

* Freemium model:

  * Free: scan + basic score
  * Premium:

    * personalization
    * price tracking
    * advanced AI insights

* Affiliate revenue:

  * “Buy now” links from stores

---

## phase 8. Competitive Advantage

| Feature            | Yuka | Neutralens |
| ------------------ | ---- | ---------- |
| Generic score      | ✅    | ❌          |
| Personalized score | ❌    | ✅          |
| Price comparison   | ❌    | ✅          |
| Nearby stores      | ❌    | ✅          |
| AI explanations    | ❌    | ✅          |
| No-scan search     | ❌    | ✅          |

---

### phase 9. MVP Scope (Build THIS first)

1. Barcode scan
2. Product page (score + ingredients)
3. Manual search
4. Basic personalization (1–2 inputs)
5. Simple alternatives

---

### phase 10. Future Vision

Neutralens becomes:

* The “Google Maps + Yelp + Yuka” of products
* A decision engine for everything you consume
