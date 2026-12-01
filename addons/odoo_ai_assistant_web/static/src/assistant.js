/** @odoo-module **/
import { Component, signal, onWillDestroy } from "@odoo/owl";
import { registry } from "@web/core/registry";
import { useService } from "@web/core/utils/hooks";
import { examples, plan, run } from "./query";

class VoiceAssistant extends Component {
    static template = "odoo_ai_assistant_web.Chat";
    orm = useService("orm");
    question = signal("");
    language = signal("en-IN");
    busy = signal(false);
    listening = signal(false);
    error = signal("");
    messages = signal([]);
    examples = examples;
    setup(){
        this.dead=false;
        onWillDestroy(()=>{this.dead=true;this.recognition?.abort();});
    }
    setQuestion(ev){this.question.set(ev.target.value);}
    setLanguage(ev){this.language.set(ev.target.value);}
    choose(q){this.question.set(q);}
    clear(){if(!this.busy()&&!this.listening())this.messages.set([]);}
    cell(v){if(v===false||v==null)return "—";if(Array.isArray(v))return v[1]??v.join(", ");if(typeof v==="number")return new Intl.NumberFormat(undefined,{maximumFractionDigits:6}).format(v);return String(v);}
    async submit(ev){
        ev.preventDefault();
        if(this.busy()||this.listening())return;
        const q=this.question().trim();if(!q)return;
        this.error.set("");this.busy.set(true);
        try{
            const spec=plan(q), result=await run(this.orm,spec);
            if(!this.dead){this.messages.set([...this.messages(),{q,label:spec.label,filter:JSON.stringify(spec.domain),...result}].slice(-15));this.question.set("");}
        }catch(e){if(!this.dead)this.error.set(e?.data?.message||e.message||"Query failed.");}
        finally{if(!this.dead)this.busy.set(false);}
    }
    voice(){
        if(this.busy())return;
        if(this.listening()){this.recognition?.stop();return;}
        const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
        if(!Speech){this.error.set("Speech recognition unavailable. Type your question or use a supported browser.");return;}
        if(!window.confirm("Your browser may send microphone audio to its speech recognition provider. Continue?"))return;
        try{
            const r=new Speech();this.recognition=r;r.lang=this.language();r.interimResults=false;r.continuous=false;
            r.onresult=e=>{if(!this.dead)this.question.set(e.results[0][0].transcript);};
            r.onerror=e=>{if(!this.dead){this.error.set("Voice error: "+e.error);this.listening.set(false);}};
            r.onend=()=>{if(!this.dead)this.listening.set(false);};
            this.error.set("");this.listening.set(true);r.start();
        }catch(e){this.listening.set(false);this.error.set(e.message);}
    }
}
registry.category("actions").add("odoo_ai_assistant_web.chat",VoiceAssistant);
