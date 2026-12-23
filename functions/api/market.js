// Cloudflare Pages Function: server-side market-data gateway.
// Required settings: TWELVE_DATA_API_KEY (secret), WC_MARKET_DATA_MODE=commercial,
// WC_MARKET_DATA_LICENSE=approved. Set LICENSE only after written provider approval.
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const intervals=new Set(["1min","5min","15min","30min","1h","4h","1day","1week","1month"]);
export async function onRequestGet({request,env}){
 const u=new URL(request.url),action=u.searchParams.get("action"),symbol=(u.searchParams.get("symbol")||"").trim().toUpperCase(),market=u.searchParams.get("market")||"US";
 if(!["quote","history","search"].includes(action))return json({error:"Unsupported market-data action."},400);
 if(!symbol||symbol.length>32||!/^[A-Z0-9._:-]+$/.test(symbol))return json({error:"A valid stock symbol is required."},400);
 if(!["US","Global"].includes(market))return json({error:"Unsupported market region."},400);
 if(market==="Global"&&env.WC_INTL_DATA_LICENSE!=="approved")return json({error:"International stock data is disabled until Twelve Data confirms the required regional commercial and exchange licenses.",code:"INTERNATIONAL_LICENSE_NOT_ENABLED"},503);
 if(env.WC_MARKET_DATA_MODE!=="commercial"||env.WC_MARKET_DATA_LICENSE!=="approved")return json({error:"Public stock data is disabled pending written commercial-display and exchange-license approval.",code:"LICENSE_NOT_ENABLED"},503);
 if(!env.TWELVE_DATA_API_KEY)return json({error:"Server-side market-data API key is not configured.",code:"PROVIDER_KEY_MISSING"},503);
 let endpoint=action,params={symbol,apikey:env.TWELVE_DATA_API_KEY};
 if(action==="history"){
  const interval=u.searchParams.get("interval")||"15min";
  if(!intervals.has(interval))return json({error:"Unsupported chart interval."},400);
  endpoint="time_series";params={...params,interval,outputsize:"500",timezone:"UTC",format:"JSON"};
 }
 if(action==="search"){endpoint="symbol_search";params={...params,outputsize:"30"};}
 const target=new URL("https://api.twelvedata.com/"+endpoint);
 Object.entries(params).forEach(([k,v])=>target.searchParams.set(k,v));
 try{
  const response=await fetch(target.toString(),{headers:{accept:"application/json"}});
  const data=await response.json();
  if(!response.ok||data.status==="error"||data.code)return json({error:String(data.message||"Market-data provider request failed.").slice(0,240),code:"PROVIDER_ERROR"},502);
  if(action==="quote"){
   const price=Number(data.close??data.price);
   if(!Number.isFinite(price))return json({error:"Provider did not return a valid quote.",code:"QUOTE_UNAVAILABLE"},502);
   return json({symbol,price,timestamp:data.timestamp||null,currency:data.currency||"USD",exchange:data.exchange||null,source:"Twelve Data"});
  }
  if(action==="history"){
   if(!Array.isArray(data.values))return json({error:"Provider did not return historical candles.",code:"HISTORY_UNAVAILABLE"},502);
   return json({symbol,values:data.values,meta:data.meta||{},source:"Twelve Data"});
  }
  return json({symbols:Array.isArray(data.data)?data.data:[],source:"Twelve Data"});
 }catch(e){return json({error:"Unable to reach the market-data provider. Please retry.",code:"UPSTREAM_UNAVAILABLE"},502);}
}
