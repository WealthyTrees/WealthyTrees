# Trip Planner — Playbook & Brainstorm

*Sprout Planner ka master product. Koi planner ye nahi deta — yahi hamari pehchan hai.*
*Rule: education + planning only. No tips, no booking commissions hidden, no fake prices. Har estimate labelled "estimate" — asli price hamesha source par check.*

## 1. Core idea — "Trip ek kahani hai, form nahi"

Baaki apps form bharwate hain. Hum trip ko ek jeeti-jagti kahani banate hain:
**Sapna → Route → Din → Paisa → Packing → Yaadein.** Har step par Sprout saath bolta hai.

## 2. Playbook (user journey)

1. **Kahan se → kahan tak** — From / To, date, kitne din (user bole ya Sprout suggest kare: distance + mode dekh kar).
2. **Kaise jaoge** — Car / Train / Bus / Flight / Bike. Mode badalte hi poora plan badal jata hai.
3. **Route zinda hai** — Google Maps route embed + one-tap links: directions, EV chargers, petrol pumps, dhaba/cafe stoppages, hotels, hospitals (safety).
4. **Paisa saaf** — Fuel (distance ÷ mileage × fuel price), toll, hotel/night, khana/day, activities, buffer 10%. Budget split bars + per-person split. "Budget ke andar hai ya bahar" ek line me.
5. **Din-ba-din itinerary** — Har din ka card: subah/dopahar/shaam, editable. Sprout template deta hai, user apna banata hai.
6. **Ticket = reminder** — Train/flight ticket photo ya PDF upload → date/time ke saath Calendar + Reminder me auto entry. PNR note field.
7. **Packing list** — Mode + mausam ke hisaab se smart list, tick karte jao, voice se add karo.
8. **Sprout voice planning** — "Delhi se Jaipur 3 din car se trip plan karo" → trip ban gaya. "Packing me charger jodo", "Trip planner kholo".

## 3. Creative ideas (brainstorm — aage ke liye)

- **Ambience stoppages:** route par "chai break", "sunset point", "dhaba with good reviews" — sirf distance nahi, mahaul.
- **EV mode:** battery range ke hisaab se charging stops, "charge + chai" combo stops.
- **Train window seat diary:** journey ke din Diary page auto "Train journey" theme.
- **Budget guard:** kharcha likhte jao, Sprout bole "Day 2 me budget ka 60% gaya, thoda sambhal ke".
- **Split doston me:** kaun kitna dega, UPI note ready.
- **Weather-aware packing:** destination ka mausam dekh kar "baarish hai, raincoat rakho".
- **Photo yaadein:** wapas aakar photos Vision board / Diary me "Trip yaadein" page.
- **Offline pack:** route, hotel address, ticket — bina net ke khule (localStorage).
- **Return reminder:** "Kal wapas hai, hotel checkout 11 baje" Sprout khud yaad dilaye.
- **Fuel price honesty:** user apna fuel price daale, hum guess nahi karte. Estimate hamesha labelled.
- **Hotel reviews:** hum fake rating nahi dikhate — Google Maps reviews ka seedha link, user khud dekhe.
- **Slow travel badge:** train/bus/cycle trip par "Slow traveller" dot Year-in-dots me gold.

## 4. Kya NAHI karenge

- Fake prices, fake reviews, chhupa commission, booking ka jhootha vaada.
- API key wali dependency jo kal band ho jaye — Maps links/embed bina key ke.
- User ka data server par — sab isi device par.

## 5. Built now (v1)

Trip tab (Year in dots se pehle) · From-To-Days-Mode · Sprout day suggestion ·
Maps route embed + stoppage/EV/hotel links · fuel + total cost estimator ·
budget split + per-person · day-wise editable itinerary · packing checklist ·
ticket upload + calendar reminder · voice trip creation · fluid-light glass design.
