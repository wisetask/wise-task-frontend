import{S as R,A as q,W as z,V as $,r as v,d as Y,c as d,a as l,t as C,b as D,f as t,U as O,w as _,e as w,j as h,o as r,_ as ee,p as T,R as X,g as Ie,i as P,B as De,n as Re,x as I,I as pe,O as ke,m as y,k as Ge,T as Ue,F as $e,y as Ae,D as Be,q as Pe,u as Oe,X as qe}from"./index-Ca34ntet.js";import{u as ze,s as He,c as Ve}from"./GraphRulesForm.vue_vue_type_style_index_0_scoped_e6436179_lang-C0eZP6iD.js";import{c as Ke}from"./taskAccess-CzjBTuDa.js";import{T as Fe,G as Qe}from"./GuidedTour-DZxC37z8.js";import{a as We}from"./recentTasks-BRs1sGTr.js";import{U as Ze}from"./UiBackLink-C7rBcX1e.js";import{U as je}from"./UiCheckbox-xtUm7MFd.js";import{U as Je}from"./UiSegmented-DBflbWI4.js";import{G as Xe}from"./GraphEditor-BmWSOA1J.js";import{T as Ye,a as et,n as tt}from"./taskTabs-ST3jReXx.js";import{t as at,a as st,C as nt,s as ot,b as lt,c as rt,d as it}from"./taskView-CtXHv_LJ.js";import"./getSolutionGraph-ByDe2pPg.js";import{t as ut}from"./answerHandoff-4JgDaR6G.js";import{c as ve}from"./createId-UFxoC52X.js";import{t as fe}from"./backendFormat-DY0DmBF0.js";import"./tourRequests-Brx-_w-D.js";import"./UiTooltip-CxZzmqH7.js";import"./GraphCanvas-BCTf_jVh.js";import"./UiTextField-CtbeQwoN.js";import"./downloadBlob-CiOTTWno.js";import"./graphImage-BJCp3Okw.js";import"./graphFile-B2HUcJxd.js";const ct=4,me=["Верно!","В точку!","Граф сошёлся!"],_e=["Решение то же — и результат тот же. Попробуйте что-нибудь поменять.","Проверка не устала, просто решение не изменилось 🙂","Если нажимать сильнее, результат всё равно не поменяется.","Вершины переглянулись и промолчали."],dt="Пустой граф — смелое решение, но, похоже, не то.";function pt(e){const o=[];for(let a=0;a<e;a++){const i=Math.PI+Math.PI*(a+.5)/e,s=70+a*37%60;o.push({dx:Math.round(Math.cos(i)*s),dy:Math.round(Math.sin(i)*s),delay:a%4*40,color:a%ct,size:6+a%3*2})}return o}function kt(e){return me[e%me.length]}function vt(e){return e<1?"":_e[(e-1)%_e.length]}function ft(e){return e===0?dt:""}function mt(e){const a=(e instanceof R?e.graphQLErrors[0]:void 0)?.extensions?.code;return typeof a=="string"&&a.trim()||H(e)}function H(e){if(!(e instanceof R))return"";const o=e.graphQLErrors[0];if(o===void 0)return"";const a=o.extensions?.classification;return typeof a=="string"?a:""}function ge(e){return e instanceof R&&!!e.networkError}function _t(e){return ge(e)?"Нет связи с сервером.":H(e)==="NOT_FOUND"?"Такой задачи нет. Возможно, её удалили.":"Не получилось загрузить задачу."}function gt(e){return H(e)==="NOT_FOUND"}function ht(e){if(ge(e))return"Нет связи с сервером. Решение осталось на месте, попробуйте ещё раз.";const o=H(e);if(o==="UNAUTHORIZED")return"Войдите, чтобы проверить решение.";const a=e instanceof R?e.graphQLErrors[0]?.message:void 0;if(o==="BAD_REQUEST"&&a)return`Сервер не принял решение: ${a}`;const i="Не получилось проверить решение, попробуйте ещё раз.",s=mt(e);return s?`${i} Код ошибки: ${s}`:i}function yt(e,o){const a=o instanceof R?o:null,i=a?.networkError;console.warn("Ошибка проверки решения (solveTaskGraph)",{taskId:e,errorName:o instanceof Error?o.name:void 0,networkError:i?.name,httpStatus:i&&"statusCode"in i?i.statusCode:void 0,graphqlErrors:a?.graphQLErrors.map(({extensions:s,path:u})=>({classification:s?.classification,code:s?.code,path:u}))})}const Tt=q(`
  mutation SolveTaskGraph($solution: SolutionGraphInput!) {
    solveTaskGraph(solution: $solution) {
      id
      isCorrect
      pluginResults {
        plugin {
          id
          name
        }
        isCorrect
        value
        trueValue
        pluginMessage
      }
    }
  }
`);function wt(e){for(const o of e.checks)if(o.pluginType==="GRAPH_NEW_GRAPH")return!0;return!1}function Et(e,o){const a=[];return e.graph!==null&&wt(e)&&a.push(fe(e.graph,ve())),a.push(fe(o,ve())),a}function xt(){const e=v(!1),o=$(null),a=$(null);async function i(u,g){e.value=!0,o.value=null,a.value=null;try{const{data:x}=await z.mutate({mutation:Tt,variables:{solution:{taskId:u.id,graphs:Et(u,g)}}}),f=x?.solveTaskGraph;if(!f){const p=new Error("Пустой ответ сервера");throw p.name="EmptySolveResponseError",p}o.value=at(f.isCorrect,f.pluginResults??[],u)}catch(x){a.value=x}finally{e.value=!1,a.value!==null&&yt(u.id,a.value)}}function s(){o.value=null,a.value=null}return{checking:e,result:o,error:a,check:i,clear:s}}const bt=q(`
  query GetTask($id: ID!) {
    getTask(id: $id) {
      __typename
      id
      name
      description
      category
      author {
        id
        firstName
        lastName
      }
      ... on TaskGraph {
        isHiddenMistake
        rule {
          isColor
          isEdit
          isMove
          isDelete
        }
        graph {
          id
          isDirect
          vertexList {
            id
            weight
            label
            xCoordinate
            yCoordinate
            color
          }
          edgeList {
            source
            target
            weight
            label
            color
          }
        }
        conditions {
          plugin {
            id
            name
          }
          value
          mistakeText
          sign
          pluginType
        }
      }
    }
  }
`);function Ct(){const e=$(null),o=v(""),a=v(!1),i=v(!1),s=$(null);let u=0;async function g(x){u=u+1;const f=u;i.value=!0,s.value=null,e.value=null,o.value="",a.value=!1;try{const{data:p}=await z.query({query:bt,variables:{id:x},fetchPolicy:"network-only"});if(f!==u)return;const k=p.getTask;o.value=k.author?k.author.id:"";const m=st(k);m===null?a.value=!0:e.value=m}catch(p){f===u&&(s.value=p)}finally{f===u&&(i.value=!1)}}return{view:e,authorId:o,isUnsupported:a,loading:i,error:s,load:g}}const St=q(`
  query GetNextTasks($category: String, $pageSize: Int!) {
    getAllTasks(
      request: {
        pagination: { page: 0, pageSize: $pageSize }
        filter: { category: $category, taskType: GRAPH }
      }
    ) {
      items {
        id
        name
      }
    }
  }
`);function Mt(e,o,a){const i=[];for(const u of e)u.id!==o&&i.push(u);if(i.length===0)return null;const s=Math.min(Math.floor(a*i.length),i.length-1);return i[s]}const Lt=30;function Nt(){const e=$(null);async function o(a,i){e.value=null;try{const{data:s}=await z.query({query:St,variables:{category:i.trim()===""?null:i.trim(),pageSize:Lt}}),u=[];for(const g of s.getAllTasks.items??[])u.push({id:g.id,name:g.name});e.value=Mt(u,a,Math.random())}catch{e.value=null}}return{next:e,load:o}}const It=q(`
  mutation DeleteTask($id: ID!) {
    deleteTask(id: $id)
  }
`);function Dt(e){if(!(e instanceof R))return"Не получилось удалить задачу. Попробуйте позже.";if(e.networkError)return"Нет связи с сервером. Задача не удалена.";const o=e.graphQLErrors[0],a=o===void 0?"":o.extensions?.classification;return a==="FORBIDDEN"?"Удалить задачу может только её автор или администратор.":a==="NOT_FOUND"?"Задачи уже нет — возможно, её удалили раньше.":"Не получилось удалить задачу. Попробуйте позже."}const Rt={class:"task-delete"},Gt={key:1,class:"task-delete__confirm",role:"alert"},Ut={class:"task-delete__actions"},$t={key:2,class:"task-delete__error",role:"alert"},At=Y({__name:"TaskDeleteButton",props:{taskId:{},taskName:{}},emits:["deleted"],setup(e,{emit:o}){const a=e,i=o,s=v(!1),u=v(!1),g=v("");async function x(){u.value=!0,g.value="";try{await z.mutate({mutation:It,variables:{id:a.taskId}}),i("deleted")}catch(f){g.value=Dt(f),s.value=!1}finally{u.value=!1}}return(f,p)=>(r(),d("div",Rt,[s.value?(r(),d("div",Gt,[l("span",null," Удалить «"+C(e.taskName)+"»? Попытки студентов останутся без задачи. Отменить нельзя. ",1),l("div",Ut,[D(t(O),{variant:"danger",size:"sm",loading:u.value,onClick:x},{default:_(()=>[...p[2]||(p[2]=[w(" Удалить ",-1)])]),_:1},8,["loading"]),D(t(O),{size:"sm",disabled:u.value,onClick:p[1]||(p[1]=k=>s.value=!1)},{default:_(()=>[...p[3]||(p[3]=[w("Отмена",-1)])]),_:1},8,["disabled"])])])):(r(),d("button",{key:0,type:"button",class:"task-delete__open",onClick:p[0]||(p[0]=k=>s.value=!0)}," Удалить задачу ")),g.value!==""?(r(),d("p",$t,C(g.value),1)):h("",!0)]))}}),Bt=ee(At,[["__scopeId","data-v-12021542"]]),Pt=Y({__name:"TaskEditLink",props:{taskId:{}},setup(e){return(o,a)=>(r(),T(t(X),{class:"task-edit-link",to:{name:"task-edit",params:{id:e.taskId}}},{default:_(()=>[...a[0]||(a[0]=[l("svg",{class:"task-edit-link__icon",viewBox:"0 0 16 16","aria-hidden":"true"},[l("path",{d:"M3 13 L3.6 10.4 L10.8 3.2 L12.8 5.2 L5.6 12.4 Z M9.6 4.4 L11.6 6.4"})],-1),w(" Изменить задачу ",-1)])]),_:1},8,["to"]))}}),Ot=ee(Pt,[["__scopeId","data-v-b3f52bdf"]]),qt={key:0,class:"task-page__message"},zt={key:1,class:"task-page__message task-page__message--error",role:"alert"},Ht={key:2,class:"task-page__message"},Vt=["disabled","aria-busy"],Kt={key:0,viewBox:"0 0 24 24","aria-hidden":"true"},Ft={key:1,viewBox:"0 0 24 24","aria-hidden":"true"},Qt={id:"task-panel-answer",class:"task-page__answer","aria-labelledby":"task-page-answer-title"},Wt={class:"task-page__tools"},Zt={key:1,class:"task-page__divider","aria-hidden":"true"},jt={class:"task-page__check"},Jt={class:"task-page__next-words"},Xt={class:"task-page__next-name"},Yt={key:"error",class:"task-page__check-error",role:"alert"},ea={class:"task-page__check-row"},ta=["aria-busy"],aa={class:"task-page__check-icon","aria-hidden":"true"},sa={key:0,class:"task-page__check-dots"},na={key:1,viewBox:"0 0 24 24"},oa={key:2,viewBox:"0 0 24 24"},la={key:1,class:"task-page__scan","aria-hidden":"true"},ra=1400,ia=600,ua=Y({__name:"TaskPage",setup(e){const o=pt(18),a=Pe(),i=Oe(),{view:s,authorId:u,isUnsupported:g,loading:x,error:f,load:p}=Ct(),{checking:k,result:m,error:te,check:he,clear:ae}=xt(),ye=Ie(),{next:A,load:Te}=Nt(),se=y(()=>Ke(ye.user,u.value));function we(){i.push({name:"tasks"})}const E=v(Ve(!1)),G=v(0),B=v(0),V=v(0),K=v(0),b=v(""),S=v(0),F=v(!1),Q=v(null);let W=0,Z=0;const ne=v(null),{width:Ee}=ze(ne),M=y(()=>tt(Ee.value)),L=v("condition"),oe=y(()=>String(a.params.id)),xe=y(()=>s.value===null?[]:lt(s.value)),le=y(()=>s.value!==null&&rt(s.value)),re=y(()=>te.value===null?"":ht(te.value)),be=y(()=>s.value===null?{}:it(s.value,m.value)),U=y(()=>m.value!==null&&m.value.isCorrect),Ce=y(()=>kt(Math.max(V.value-1,0))),Se=y(()=>{if(m.value===null||m.value.isCorrect)return"";const c=vt(B.value);return c!==""?c:ft(E.value.vertices.length)}),ie=y(()=>k.value?"Проверяю":U.value?"Решено верно":M.value?"Проверить":"Проверить решение");P(oe,c=>{L.value="condition",p(c)},{immediate:!0}),P(s,c=>{if(ue(),c!==null){qe(c.name),We({id:c.id,name:c.name});const n=ut(c.id);n!==null&&(E.value=n,G.value=G.value+1)}}),P(E,()=>{ae(),B.value=0}),P(m,c=>{c!==null&&(K.value=K.value+1,c.isCorrect?(s.value!==null&&Te(s.value.id,s.value.category),V.value=V.value+1,j("success"),Q.value!==null&&Q.value.playWave()):j("error"))});function j(c){window.clearTimeout(W),b.value=c,S.value=S.value+1,W=window.setTimeout(()=>{b.value=""},ra)}function ue(){s.value!==null&&(E.value=ot(s.value),G.value=G.value+1)}function Me(){ue(),window.clearTimeout(Z),F.value=!0,Z=window.setTimeout(()=>{F.value=!1},ia)}function Le(c){E.value=He(E.value,c)}function J(){if(!(s.value===null||k.value)){if(L.value="answer",m.value!==null&&!m.value.isCorrect){B.value=B.value+1,j("error");return}he(s.value,E.value)}}function ce(c){c.key==="Enter"&&(c.ctrlKey||c.metaKey)&&(c.preventDefault(),J())}function Ne(c){const n=o[c];return{"--dx":n.dx+"px","--dy":n.dy+"px",width:n.size+"px",height:n.size+"px",animationDelay:n.delay+"ms"}}return De(()=>{window.addEventListener("keydown",ce)}),Re(()=>{window.removeEventListener("keydown",ce),window.clearTimeout(W),window.clearTimeout(Z)}),(c,n)=>(r(),d("main",{ref_key:"root",ref:ne,class:"task-page"},[t(x)?(r(),d("p",qt,[...n[3]||(n[3]=[l("span",{class:"task-page__loader","aria-hidden":"true"},[l("span"),l("span"),l("span")],-1),w(" Загружаю задачу… ",-1)])])):t(f)!==null?(r(),d("div",zt,[l("span",null,C(t(_t)(t(f))),1),t(gt)(t(f))?(r(),T(t(O),{key:0,size:"sm",to:{name:"tasks"}},{default:_(()=>[...n[4]||(n[4]=[w("К списку задач",-1)])]),_:1})):(r(),T(t(O),{key:1,size:"sm",onClick:n[0]||(n[0]=N=>t(p)(oe.value))},{default:_(()=>[...n[5]||(n[5]=[w("Повторить",-1)])]),_:1}))])):t(g)?(r(),d("p",Ht," Это задача на написание кода. Такие задачи новый сайт пока не открывает. ")):t(s)!==null?(r(),d("div",{key:3,class:I(["task-page__body",{"task-page__body--tabs":M.value}])},[M.value?(r(),T(t(Je),{key:0,modelValue:L.value,"onUpdate:modelValue":n[1]||(n[1]=N=>L.value=N),class:"task-page__tabs",options:t(Ye),label:"Часть задачи"},null,8,["modelValue","options"])):h("",!0),pe(D(t(et),{id:"task-panel-condition",view:t(s),hints:xe.value,marks:be.value,checking:t(k),pinned:M.value},{top:_(()=>[D(t(Ze),{to:{name:"tasks"}},{default:_(()=>[...n[6]||(n[6]=[w("Все задачи",-1)])]),_:1})]),bottom:_(()=>[l("button",{type:"button",class:I(["task-page__side-check",{"task-page__side-check--solved":U.value&&!t(k)}]),disabled:t(k),"aria-busy":t(k),title:"Проверить решение (Ctrl+Enter)",onClick:J},[U.value&&!t(k)?(r(),d("svg",Kt,[...n[7]||(n[7]=[l("path",{d:"M5 12.5 L10 17.5 L19 7"},null,-1)])])):(r(),d("svg",Ft,[...n[8]||(n[8]=[l("circle",{cx:"6",cy:"17",r:"2.5"},null,-1),l("circle",{cx:"12",cy:"7",r:"2.5"},null,-1),l("circle",{cx:"18",cy:"17",r:"2.5"},null,-1),l("path",{d:"M7.3 14.8 L10.7 9.2 M13.3 9.2 L16.7 14.8 M8.5 17 H15.5"},null,-1)])])),w(" "+C(ie.value),1)],10,Vt),se.value?(r(),T(Ot,{key:0,"task-id":t(s).id},null,8,["task-id"])):h("",!0),se.value?(r(),T(Bt,{key:1,"task-id":t(s).id,"task-name":t(s).name,onDeleted:we},null,8,["task-id","task-name"])):h("",!0)]),_:1},8,["view","hints","marks","checking","pinned"]),[[ke,!M.value||L.value==="condition"]]),pe(l("section",Qt,[n[16]||(n[16]=l("h2",{id:"task-page-answer-title",class:"task-page__hidden-title"},"Ваше решение",-1)),(r(),T(t(Xe),{ref_key:"editor",ref:Q,key:G.value,graph:E.value,"onUpdate:graph":n[2]||(n[2]=N=>E.value=N),rules:t(s).rules,hints:!1,class:"task-page__editor"},{tools:_(()=>[l("div",Wt,[le.value?(r(),T(t(je),{key:0,"model-value":E.value.isDirected,label:"Ориентированный","onUpdate:modelValue":Le},null,8,["model-value"])):h("",!0),le.value?(r(),d("span",Zt)):h("",!0),l("button",{type:"button",class:I(["task-page__tool",{"task-page__tool--spin":F.value}]),title:"Вернуть решение к началу",onClick:Me},[...n[9]||(n[9]=[l("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[l("path",{d:"M4 12 A8 8 0 1 0 6.5 6.2"}),l("path",{d:"M4 4 V9 H9"})],-1),w(" Заново ",-1)])],2)])]),actions:_(()=>[l("div",jt,[D(Ue,{name:"task-page-card",mode:"out-in"},{default:_(()=>[t(m)!==null?(r(),T(t(nt),{key:K.value,class:"task-page__result",result:t(m),"success-title":Ce.value,note:Se.value,closable:"",onClose:t(ae)},Ge({_:2},[t(m).isCorrect?{name:"actions",fn:_(()=>[t(A)!==null?(r(),T(t(X),{key:0,class:"task-page__next",to:{name:"task",params:{id:t(A).id}},title:t(A).name},{default:_(()=>[l("span",Jt,[n[10]||(n[10]=l("span",{class:"task-page__next-label"},"Следующая задача",-1)),l("span",Xt,C(t(A).name),1)]),n[11]||(n[11]=l("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[l("path",{d:"M5 12 H19 M13 6 L19 12 L13 18"})],-1))]),_:1},8,["to","title"])):h("",!0),D(t(X),{class:"task-page__to-list",to:{name:"tasks"}},{default:_(()=>[...n[12]||(n[12]=[w(" К списку задач ",-1)])]),_:1})]),key:"0"}:void 0]),1032,["result","success-title","note","onClose"])):re.value!==""?(r(),d("div",Yt,C(re.value),1)):h("",!0)]),_:1}),l("div",ea,[b.value==="success"?(r(),d("span",{key:S.value,class:"task-page__sparks","aria-hidden":"true"},[(r(!0),d($e,null,Ae(t(o),(N,de)=>(r(),d("span",{key:de,class:I(["task-page__spark","task-page__spark--"+N.color]),style:Be(Ne(de))},null,6))),128))])):h("",!0),l("button",{type:"button",class:I(["task-page__check-button",{"task-page__check-button--busy":t(k),"task-page__check-button--solved":U.value&&!t(k),"task-page__check-button--shake-a":b.value==="error"&&S.value%2===0,"task-page__check-button--shake-b":b.value==="error"&&S.value%2===1}]),"aria-busy":t(k),title:"Проверить решение (Ctrl+Enter)",onClick:J},[l("span",aa,[t(k)?(r(),d("span",sa,[...n[13]||(n[13]=[l("span",null,null,-1),l("span",null,null,-1),l("span",null,null,-1)])])):U.value?(r(),d("svg",na,[...n[14]||(n[14]=[l("path",{d:"M5 12.5 L10 17.5 L19 7"},null,-1)])])):(r(),d("svg",oa,[...n[15]||(n[15]=[l("circle",{cx:"6",cy:"17",r:"2.5"},null,-1),l("circle",{cx:"12",cy:"7",r:"2.5"},null,-1),l("circle",{cx:"18",cy:"17",r:"2.5"},null,-1),l("path",{d:"M7.3 14.8 L10.7 9.2 M13.3 9.2 L16.7 14.8 M8.5 17 H15.5"},null,-1)])]))]),w(" "+C(ie.value),1)],10,ta)])])]),_:1},8,["graph","rules"])),b.value!==""?(r(),d("div",{key:"flash-"+S.value,class:I(["task-page__flash","task-page__flash--"+b.value]),"aria-hidden":"true"},null,2)):h("",!0),t(k)?(r(),d("div",la)):h("",!0)],512),[[ke,!M.value||L.value==="answer"]])],2)):h("",!0),t(s)!==null?(r(),T(t(Qe),{key:4,id:"task",steps:t(Fe),delay:1200},null,8,["steps"])):h("",!0)],512))}}),Da=ee(ua,[["__scopeId","data-v-d037485f"]]);export{Da as default};
