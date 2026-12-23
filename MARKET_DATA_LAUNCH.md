# Wick & Candle — Commercial Stock Market Data Setup

## Current implementation

The site now has a Cloudflare Pages Function at `/api/market` that proxies Twelve Data requests from the server. The provider API key is never placed in `index.html` or sent to a browser.

The stock chart requests historical OHLCV candles. The quote panel requests the latest quote and refreshes it periodically after the commercial gate is enabled. This is not yet a broker connection and does not place real-money trades.

## Licensing must be confirmed before public display

Do not use Twelve Data's free Basic key to show stock prices or charts to Wick & Candle users. Basic is for internal/non-display evaluation only.

Before launch, contact Twelve Data and obtain written confirmation covering:
- External display of US equity quotes and charts on a public website/app.
- The specific exchanges/venues and whether the feed is consolidated or venue-limited.
- Whether the US Equities External Distribution add-on or any other exchange licenses are required.
- Any international markets you plan to display, approved separately.
- Required attribution and any display, caching, retention, or traffic restrictions.

Twelve Data's published business plans list Venture from $149/month and identify external display access. Its published US-equity external-distribution add-on is listed from $2,400/year. The standard real-time US feed is sourced from venues that do not require an exchange license and represents about 5% of US trading volume; full-market real-time coverage requires a sales discussion. Confirm the exact package and price with Twelve Data before paying.

Show the required attribution near every public data display: “Data provided by Twelve Data”, linked to https://twelvedata.com, subject to the final contract's wording.

## Cloudflare Pages environment configuration

In Cloudflare:
1. Open **Workers & Pages** and select the **wick-and-candle** Pages project.
2. Open **Settings → Variables and Secrets**.
3. Add the following for the **Production** environment:
   - **Secret** `TWELVE_DATA_API_KEY`: paste the API key from the approved Twelve Data business account.
   - **Plaintext variable** `WC_MARKET_DATA_MODE`: `commercial`
   - **Plaintext variable** `WC_MARKET_DATA_LICENSE`: set to `approved` only after written approval for US external display is received.
   - **Plaintext variable** `WC_INTL_DATA_LICENSE`: set to `approved` only after separate written approval for the international markets being displayed.
4. Save the settings and trigger a new production deployment.

Do not paste the API key into GitHub, website HTML, a browser console, or this chat.

## Safety gates

- If `WC_MARKET_DATA_LICENSE` is not `approved`, the API returns a clear disabled response and does not query the provider.
- International symbols additionally require `WC_INTL_DATA_LICENSE=approved`.
- Keep international access disabled until the provider confirms each relevant market.
- Do not enable real-money trading from this market-data connection. Real-money orders require a separate regulated broker integration.
- Do not represent the current periodic quote refresh as a tick-by-tick streaming feed.

## API routes

- Quote: `/api/market?action=quote&market=US&symbol=AAPL`
- Historical candles: `/api/market?action=history&market=US&symbol=AAPL&interval=15min`
- International data requires `market=Global` and the separate international approval gate.

Supported intervals: 1min, 5min, 15min, 30min, 1h, 4h, 1day, 1week, 1month.
