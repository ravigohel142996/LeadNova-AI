# LeadNova AI

SVC Buildathon 2026 · Problem 02 · Business growth and marketing automation

[Open the demo](https://leadnova-ravi-svc.vercel.app) or launch locally. The queue prioritises follow-up for fictional business enquiries. No real contacts, credentials, external messaging or paid model services are required.

## Quick start

Use Python 3.12 in this folder. Create and activate a virtual environment first if desired.

    python -m pip install -r requirements.txt
    python -m uvicorn index:app

Open http://127.0.0.1:8000 and /docs. The compiled React app and fitted JSON model are included. Rebuild the browser bundle with Node 20+, npm ci and npm run build. To regenerate the model and data, install scikit-learn==1.8.0 and run python train.py. Restart the server after retraining. To check all 1,000 held-out probabilities against the API, install httpx==0.28.1 and run python verify.py.

## Demo path

1. Review expected pipeline value and click the highest scoring lead.
2. Search the queue by channel, ID or priority. Review the signed reasons and copy a draft.
3. Download sample.csv from Leads. Import a mock CSV with the same header and 1–250 unique IDs. Files must be under 100,000 bytes. Parsed records go to the scoring server and are held in browser memory for this session. Refresh to reset.
4. Run the two-hour response cap, then compare it with 72 hours. No other feature changes.
5. Choose a campaign channel and print the current view to PDF. Campaign and follow-up copy use reviewed rules and templates. No automatic sending.

POST /api/score accepts an array. Example:

    [{"id":"A1","channel":"Social","hours":2,"visits":4,"demo":1,"amount":12000}]

IDs are 1–24 ASCII alphanumeric characters, hyphens or underscores. Channels are Social, Referral, Search and Email. Response time is 0–72 hours, visits 1–9, demo request 0/1 and potential value 1–10,000,000 whole INR. IDs and amounts are excluded from scoring. GET /api/metrics returns held-out evaluation results.

## Method and limits

history.csv contains 5,000 simulated records (seed 76). train.py draws a Bernoulli outcome using a noisy logistic formula. Training uses 4,000 records with a stratified split (seed 17). holdout.csv includes the 1,000 test probabilities. The first 60 holdout inputs without labels supply the dashboard sample. A log transform compresses response delays and one-hot indicators encode acquisition channels. Three reasons rank absolute contributions relative to training means, combining the channel indicators into one term. The high and medium cutoffs are 65% and 35%. The evaluation threshold is 50%.

Accuracy 74.6%, precision 69.7%, recall 54.1%, ROC AUC 0.771. Majority baseline 63.4%. Synthetic assumptions are shared by training and test data. Expected value assumes full deal amount if converted and zero otherwise. Changes in a model estimate do not prove incremental sales. Test with real opt-in data, a later cohort and a randomized intervention before operational use.

AI tools assisted with design, implementation, testing, deployment and documentation. This prototype has no persistent CRM storage, authentication, paid inference or outbound sending. Use mock data only.

## Daily call planning

Open Guided tour for a five-step introduction. Select 3, 5, 10 or 20 slots to rank the highest scoring pending leads. Click a lead ID to inspect it, then mark it reviewed to refill the batch. Undo reverses the most recent review. Export call list downloads the pending batch as CSV. Reviews reset on refresh or a successful new import. A review does not send a message or record a completed call.
