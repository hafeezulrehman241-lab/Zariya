# Zariya — P2P Lending (PKR) & Streamlit App

Peer-to-peer lending platform in PKR capped at PKR 500,000 with KIBOR + minimal risk premium pricing, 5-factor credit risk scoring, fractional co-lending, and NumPy/Matplotlib analytics.

## Deploy on Streamlit Community Cloud

The repository root contains the ready-to-deploy Streamlit entrypoint and dependencies:

- `streamlit_app.py` — Standalone Streamlit application (`streamlit`, `numpy`, `matplotlib`)
- `requirements.txt` — Python package dependencies
- `.streamlit/config.toml` — Streamlit theme and server configuration

### Steps to Deploy

1. Ensure these unzipped files are pushed to your GitHub repository (`hafeezulrehman241-lab/Zariya`).
2. Go to [share.streamlit.io](https://share.streamlit.io) and click **Create app**.
3. Select repository `hafeezulrehman241-lab/Zariya`, branch `main`, and set **Main file path** to `streamlit_app.py`.
4. Click **Deploy**.

### Run Streamlit Locally

```bash
pip install -r requirements.txt
streamlit run streamlit_app.py
```

## Run the Interactive Web Studio (Node.js)

```bash
npm install
npm run dev
```
