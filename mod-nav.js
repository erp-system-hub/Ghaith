/* =====================================================================
   ترتيب المديولات والتبويبات بمعيار الـ ERP (تنقّل فقط — مفاتيح الصلاحيات كما هي):
   • ترتيب المديولات: الإيرادات (التبرعات) ← البرامج (المستفيدون) ← دورة الشراء والمخزون والإنتاج ← الموارد البشرية ← الحسابات ← الاعتمادات ← الاستيراد ← الإعدادات
   • داخل كل مديول: لوحة التحكم ← العمليات اليومية ← التقارير والاستعلامات ← الإعداد (البيانات الأساسية)
   ===================================================================== */
(()=>{
const GR={
 don:[['',['d_dash']],['العمليات',['d_don','d_donors','d_plg','d_com']],['التقارير',['d_rep','d_crep','d_cmp','d_evt']],['الإعداد',['d_chn']]],
 ben:[['العمليات',['b_ben','b_aid']],['التقارير',['b_rep']],['الإعداد',['b_prog']]],
 proc:[['',['p_dash']],['العمليات',['p_pr','p_rfq','p_po','p_inv','p_ct']],['التقارير',['p_rep']],['الإعداد',['p_sup','p_svc']]],
 inv:[['',['i_dash']],['العمليات',['i_req','i_grn','i_iss','i_trf','i_cnt']],['الأرصدة والتخطيط',['i_stock','i_plan','i_lot']],['التقارير',['i_rep']],['الإعداد',['i_items','i_wh']]],
 sal:[['',['s_dash']],['العمليات',['s_quo','s_inv','s_ret','s_cus']],['التقارير',['s_rep']],['الإعداد',['s_svc']]],
 mfg:[['',['m_dash']],['التكاليف',['m_bom','m_cost','m_exp','m_sim']],['الإنتاج',['m_mo','m_sch','m_qc']],['التخطيط',['m_ready','m_plan']],['التقارير',['m_rep']],['الإعداد',['m_wc']]],
 hr:[['',['h_dash']],['الأفراد',['h_emp','h_vol']],['العمليات',['h_att','h_lv','h_pay']]],
 acc:[['',['c_dash']],['اليومية والقيود',['c_je','c_dpn','c_aid']],['العهد النقدية',['c_cui','c_cua','c_cus','c_cur']],['الموردون والخزينة',['c_ap','c_adv','c_trn','c_chq','c_bnk','c_bk']],['الأصول والمنح',['c_fa','c_grn']],['التقارير والتحليل',['c_gl','c_tb','c_rep','c_dim','c_prj']],['الإعداد والإقفال',['c_coa','c_map','c_cc','c_per','c_chk']]],
 bud:[['',['bg_dash']],['العمليات',['c_bud','bg_rev']],['التقارير',['c_bvr']],['الإعداد',['bg_item','bg_dcat','c_bct']]],
 ap:[['العمليات',['ap_in','ap_dl']],['التقارير',['ap_hist']],['الإعداد',['ap_cfg']]],
 adm:[['المستخدمون والأمان',['a_pol','a_users','a_prof','a_guide','a_dept']],['البيانات الأساسية (التكويد)',['a_proj','a_cmp','a_evt']],['النظام',['a_set','a_sec','a_bak','a_cln','a_log','a_mnt']]]
};
const REN={a_je:'قيود اليومية (الأبعاد الإلزامية)',d_cmp:'تقارير الحملات والمبادرات',d_evt:'تقارير الأحداث والقوافل',a_cmp:'الحملات والمبادرات',a_evt:'الأحداث والقوافل',c_trn:'تحويلات الخزينة',c_adv:'سلف العاملين',i_trf:'تحويلات المخازن',c_ap:'ذمم الموردين والسداد',a_sec:'الحماية والجلسات',a_bak:'النسخ الاحتياطي والتصدير',a_guide:'دليل الصلاحيات',c_prj:'أداء المشروعات المالي',a_set:'الإعدادات العامة'};
const DROP={adm:['a_wf','a_je']}; // سلاسل الاعتماد صارت في وحدة «الاعتمادات»
const ORDER=['don','ben','sal','proc','inv','mfg','hr','acc','bud','ap','me','imp','adm'];
MOD_ORDER.splice(0,MOD_ORDER.length,...ORDER);
if(MODS.adm)MODS.adm.title='الإعدادات';
if(MODS.ap)Object.defineProperty(MODS.ap,'title',{value:'الاعتمادات',writable:true,configurable:true});
Object.keys(GR).forEach(k=>{const m=MODS[k];if(!m)return;const o=m.nav;
 m.nav=()=>{const map=new Map();o().forEach(n=>{if(!(DROP[k]||[]).includes(n[0]))map.set(n[0],n)});const out=[];
  GR[k].forEach(([g,keys])=>keys.forEach(key=>{const n=map.get(key);if(n){out.push([key,REN[key]||n[1],g]);map.delete(key)}}));
  map.forEach(n=>out.push([n[0],REN[n[0]]||n[1],'']));return out}});
// ترتيب الصلاحيات في محرر الأدوار بنفس الترتيب
if(typeof TABL!=='undefined')Object.keys(GR).forEach(k=>{const T=TABL[k];if(!T)return;const L=T[1],ks=[].concat(...GR[k].map(g=>g[1]));
 L.sort((a,b)=>{const i=ks.indexOf(a[0]),j=ks.indexOf(b[0]);return (i<0?999:i)-(j<0?999:j)});L.forEach(x=>{if(REN[x[0]])x[1]=REN[x[0]]})});
})();
