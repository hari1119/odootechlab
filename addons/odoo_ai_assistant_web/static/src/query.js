/** @odoo-module **/
const catalog = {
    sales: {model:"sale.order", label:"Confirmed sales orders", domain:[["state","=","sale"]], date:"date_order", fields:["name","partner_id","date_order","amount_total","currency_id"], amount:"amount_total"},
    quotes: {model:"sale.order",label:"Open quotations",domain:[["state","in",["draft","sent"]]],date:"date_order",fields:["name","partner_id","date_order","amount_total","currency_id"]},
    purchases:{model:"purchase.order",label:"Confirmed purchase orders",domain:[["state","=","purchase"]],date:"date_order",fields:["name","partner_id","date_order","amount_total","currency_id"],amount:"amount_total"},
    stock:{model:"product.product",label:"On-hand stock",domain:[],fields:["name","default_code","qty_available","uom_id"]},
    invoices:{model:"account.move",label:"Overdue posted customer invoices",domain:[["move_type","=","out_invoice"],["state","=","posted"],["amount_residual",">",0]],fields:["name","partner_id","invoice_date_due","amount_residual","currency_id"],amount:"amount_residual"},
    bills:{model:"account.move",label:"Overdue posted vendor bills",domain:[["move_type","=","in_invoice"],["state","=","posted"],["amount_residual",">",0]],fields:["name","partner_id","invoice_date_due","amount_residual","currency_id"],amount:"amount_residual"},
    manufacturing:{model:"mrp.production",label:"Manufacturing orders",domain:[],date:"create_date",fields:["name","product_id","product_qty","state","create_date"]},
    transfers:{model:"stock.picking",label:"Inventory transfers",domain:[],date:"create_date",fields:["name","partner_id","state","scheduled_date"]},
    crm:{model:"crm.lead",label:"Active CRM opportunities",domain:[["type","=","opportunity"],["active","=",true]],date:"create_date",fields:["name","partner_id","stage_id","expected_revenue"]},
};
export const examples=["How many confirmed sales orders today?", "This month sales total", "Show open quotations", "Stock for Laptop", "Show overdue customer invoices", "Total overdue vendor bills", "How many manufacturing orders this week?", "இந்த மாதம் sales total எவ்வளவு?", "Laptop stock evlo irukku?"];
const periods=[["last_month",/\b(?:last month|previous month)\b|கடந்த மாதம்/g],["this_month",/\b(?:this month|intha maasam|indha maasam)\b|இந்த மாதம்/g],["this_week",/\bthis week\b|இந்த வாரம்/g],["today",/\b(?:today|innaiku|indru)\b|இன்று|இன்னைக்கு/g]];
const utc=d=>d.toISOString().slice(0,19).replace("T"," ");
const localDate=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
export function plan(question, now=new Date()) {
    const raw=question.trim().replace(/[?!.]+$/,"").trim();
    if (!raw || raw.length>400) throw new Error("Enter a question of at most 400 characters.");
    let q=raw.toLowerCase().replace(/\s+/g," "), intent, keyword="", period="all", operation="list";
    const match=raw.match(/^(?:show\s+)?stock\s+(?:for|of)\s+(.+)$/i)||raw.match(/^(.+?)\s+stock\s+(?:evlo irukku|evvalavu|எவ்வளவு(?: இருக்கு)?)$/i);
    if(match){intent="stock";keyword=match[1].trim();if(!keyword||keyword.length>100||/[%_]/.test(keyword))throw new Error("Use a product name without wildcard characters.");}
    else {
        for(const [key,re] of periods){if(q.match(re)){if(period!=="all")throw new Error("Specify only one period.");period=key;q=q.replace(re," ");}}
        if(/\b(?:how many|count|number of|ethana|ethanai)\b|எத்தனை/.test(q)){operation="count";q=q.replace(/\b(?:how many|count|number of|ethana|ethanai)\b|எத்தனை/g," ");}
        if(/\b(?:total|sum|how much|amount)\b/.test(q)){if(operation==="count")throw new Error("Choose count or total.");operation="total";q=q.replace(/\b(?:total|sum|how much|amount)\b/g," ");}
        q=q.replace(/\b(?:show|list|please|give me|what is|the|of|evlo|evvalavu)\b|எவ்வளவு|காட்டுங்கள்|பண்ணியிருக்கோம்/g," ").replace(/\s+/g," ").trim();
        const patterns=[["sales",/^(?:confirmed )?sales(?: orders?)?$|^விற்பனை$/],["quotes",/^(?:open )?quotations?$/],["purchases",/^(?:confirmed )?purchase(?: orders?)?$/],["invoices",/^overdue (?:customer )?invoices?$/],["bills",/^overdue (?:vendor )?bills?$/],["manufacturing",/^manufacturing orders?$/],["transfers",/^(?:inventory |stock )?transfers?$/],["crm",/^(?:crm )?opportunit(?:y|ies)$/]];
        intent=patterns.find(([,re])=>re.test(q))?.[0];
    }
    if(!intent) throw new Error("Unsupported question. Try an example; custom filters and arbitrary queries are not enabled.");
    const spec=catalog[intent];
    if(operation==="total"&&!spec.amount)throw new Error("Totals are not supported for this report.");
    if(period!=="all"&&!spec.date)throw new Error("This report does not support date periods.");
    const domain=spec.domain.map(x=>[...x]);
    if(keyword)domain.push(["name","ilike",keyword]);
    if(intent==="invoices"||intent==="bills")domain.push(["invoice_date_due","<",localDate(now)]);
    if(period!=="all"){
        let a=new Date(now.getFullYear(),now.getMonth(),now.getDate()),b=new Date(a);
        if(period==="today")b.setDate(b.getDate()+1);
        if(period==="this_week"){a.setDate(a.getDate()-(a.getDay()+6)%7);b=new Date(a);b.setDate(b.getDate()+7);}
        if(period==="this_month"){a.setDate(1);b=new Date(a);b.setMonth(b.getMonth()+1);}
        if(period==="last_month"){b.setDate(1);a=new Date(b);a.setMonth(a.getMonth()-1);}
        domain.push([spec.date,">=",utc(a)],[spec.date,"<",utc(b)]);
    }
    return {...spec,domain,operation,period};
}
export async function run(orm,spec){
    if(spec.operation==="count"){const count=await orm.call(spec.model,"search_count",[spec.domain]);return {summary:count+" matching records",fields:[],rows:[]};}
    const rows=await orm.call(spec.model,"search_read",[spec.domain],{fields:spec.fields,limit:spec.operation==="total"?1001:51,order:"id desc"});
    if(spec.operation==="total"){
        if(rows.length>1000)throw new Error("More than 1,000 records; narrow the date period. No partial total shown.");
        const sums=new Map();
        for(const r of rows){const c=r.currency_id,n=r[spec.amount];if(!Array.isArray(c)||!Number.isFinite(n))throw new Error("Missing currency or amount.");const v=sums.get(c[0])||{currency:c[1],amount:0};v.amount+=n;sums.set(c[0],v);}
        return {summary:"Total for "+rows.length+" records, grouped by currency (no conversion)",fields:["currency","amount"],rows:[...sums.values()]};
    }
    return {summary:rows.length>50?"Showing first 50 records; more exist.":rows.length+" matching records",fields:spec.fields,rows:rows.slice(0,50)};
}
