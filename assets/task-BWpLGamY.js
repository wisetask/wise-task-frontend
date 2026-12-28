import{P as D,A as q,S as z,Q as A,r as v,d as Y,c as d,a as o,t as C,b as R,f as t,U as X,w as m,e as w,j as h,o as r,_ as ee,p as T,R as $,g as Ie,i as P,B as Re,n as De,x as I,I as pe,O as ke,m as y,k as Ge,T as Ue,F as $e,y as Ae,D as Be,q as Oe,u as Pe,W as qe}from"./index-DF2zxuI8.js";import{s as ze,c as He}from"./GraphRulesForm.vue_vue_type_style_index_0_scoped_e6436179_lang-CXGKkDP_.js";import{c as Ke}from"./taskAccess-CzjBTuDa.js";import{T as Ve,G as Fe}from"./GuidedTour-DSrOaWWo.js";import{a as Qe}from"./recentTasks-BRs1sGTr.js";import{T as We,u as Ze}from"./useElementSize-DsDEW3nq.js";import{U as je}from"./UiCheckbox-Cxm2tYoI.js";import{U as Je}from"./UiSegmented-CVUlE1y_.js";import{G as Xe}from"./GraphEditor-BwbjGt9K.js";import{T as Ye}from"./TaskCondition-CQwEdKJb.js";import{t as et,a as tt,C as at,s as st,b as nt,c as ot,d as lt}from"./taskView-D5l-vCWu.js";import"./getSolutionGraph-DTHYpqre.js";import{t as rt}from"./answerHandoff-BWNSPeZ6.js";import{c as ve}from"./createId-UFxoC52X.js";import{t as fe}from"./backendFormat-BiFstpKb.js";import"./tourRequests-k6bbtXdS.js";import"./UiTooltip-D1Qhgm1D.js";import"./GraphCanvas-BygnwF6W.js";import"./UiTextField-BJbtgV9D.js";import"./downloadBlob-CiOTTWno.js";import"./graphImage-DSro3Jnf.js";import"./graphFile-DKcIOr6q.js";const it=4,_e=["Верно!","В точку!","Граф сошёлся!"],me=["Решение то же — и результат тот же. Попробуйте что-нибудь поменять.","Проверка не устала, просто решение не изменилось 🙂","Если нажимать сильнее, результат всё равно не поменяется.","Вершины переглянулись и промолчали."],ut="Пустой граф — смелое решение, но, похоже, не то.";function ct(e){const l=[];for(let a=0;a<e;a++){const i=Math.PI+Math.PI*(a+.5)/e,s=70+a*37%60;l.push({dx:Math.round(Math.cos(i)*s),dy:Math.round(Math.sin(i)*s),delay:a%4*40,color:a%it,size:6+a%3*2})}return l}function dt(e){return _e[e%_e.length]}function pt(e){return e<1?"":me[(e-1)%me.length]}function kt(e){return e===0?ut:""}function vt(e){const a=(e instanceof D?e.graphQLErrors[0]:void 0)?.extensions?.code;return typeof a=="string"&&a.trim()||H(e)}function H(e){if(!(e instanceof D))return"";const l=e.graphQLErrors[0];if(l===void 0)return"";const a=l.extensions?.classification;return typeof a=="string"?a:""}function ge(e){return e instanceof D&&!!e.networkError}function ft(e){return ge(e)?"Нет связи с сервером.":H(e)==="NOT_FOUND"?"Такой задачи нет. Возможно, её удалили.":"Не получилось загрузить задачу."}function _t(e){return H(e)==="NOT_FOUND"}function mt(e){if(ge(e))return"Нет связи с сервером. Решение осталось на месте, попробуйте ещё раз.";const l=H(e);if(l==="UNAUTHORIZED")return"Войдите, чтобы проверить решение.";const a=e instanceof D?e.graphQLErrors[0]?.message:void 0;if(l==="BAD_REQUEST"&&a)return`Сервер не принял решение: ${a}`;const i="Не получилось проверить решение, попробуйте ещё раз.",s=vt(e);return s?`${i} Код ошибки: ${s}`:i}function gt(e,l){const a=l instanceof D?l:null,i=a?.networkError;console.warn("Ошибка проверки решения (solveTaskGraph)",{taskId:e,errorName:l instanceof Error?l.name:void 0,networkError:i?.name,httpStatus:i&&"statusCode"in i?i.statusCode:void 0,graphqlErrors:a?.graphQLErrors.map(({extensions:s,path:u})=>({classification:s?.classification,code:s?.code,path:u}))})}const ht=q(`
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
`);function yt(e){for(const l of e.checks)if(l.pluginType==="GRAPH_NEW_GRAPH")return!0;return!1}function Tt(e,l){const a=[];return e.graph!==null&&yt(e)&&a.push(fe(e.graph,ve())),a.push(fe(l,ve())),a}function wt(){const e=v(!1),l=A(null),a=A(null);async function i(u,g){e.value=!0,l.value=null,a.value=null;try{const{data:b}=await z.mutate({mutation:ht,variables:{solution:{taskId:u.id,graphs:Tt(u,g)}}}),f=b?.solveTaskGraph;if(!f){const p=new Error("Пустой ответ сервера");throw p.name="EmptySolveResponseError",p}l.value=et(f.isCorrect,f.pluginResults??[],u)}catch(b){a.value=b}finally{e.value=!1,a.value!==null&&gt(u.id,a.value)}}function s(){l.value=null,a.value=null}return{checking:e,result:l,error:a,check:i,clear:s}}const Et=q(`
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
`);function bt(){const e=A(null),l=v(""),a=v(!1),i=v(!1),s=A(null);let u=0;async function g(b){u=u+1;const f=u;i.value=!0,s.value=null,e.value=null,l.value="",a.value=!1;try{const{data:p}=await z.query({query:Et,variables:{id:b},fetchPolicy:"network-only"});if(f!==u)return;const k=p.getTask;l.value=k.author?k.author.id:"";const _=tt(k);_===null?a.value=!0:e.value=_}catch(p){f===u&&(s.value=p)}finally{f===u&&(i.value=!1)}}return{view:e,authorId:l,isUnsupported:a,loading:i,error:s,load:g}}const xt=[{value:"condition",label:"Условие"},{value:"answer",label:"Решение"}];function Ct(e){return e>0&&e<We}const St=q(`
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
`);function Mt(e,l,a){const i=[];for(const u of e)u.id!==l&&i.push(u);if(i.length===0)return null;const s=Math.min(Math.floor(a*i.length),i.length-1);return i[s]}const Lt=30;function Nt(){const e=A(null);async function l(a,i){e.value=null;try{const{data:s}=await z.query({query:St,variables:{category:i.trim()===""?null:i.trim(),pageSize:Lt}}),u=[];for(const g of s.getAllTasks.items??[])u.push({id:g.id,name:g.name});e.value=Mt(u,a,Math.random())}catch{e.value=null}}return{next:e,load:l}}const It=q(`
  mutation DeleteTask($id: ID!) {
    deleteTask(id: $id)
  }
`);function Rt(e){if(!(e instanceof D))return"Не получилось удалить задачу. Попробуйте позже.";if(e.networkError)return"Нет связи с сервером. Задача не удалена.";const l=e.graphQLErrors[0],a=l===void 0?"":l.extensions?.classification;return a==="FORBIDDEN"?"Удалить задачу может только её автор или администратор.":a==="NOT_FOUND"?"Задачи уже нет — возможно, её удалили раньше.":"Не получилось удалить задачу. Попробуйте позже."}const Dt={class:"task-delete"},Gt={key:1,class:"task-delete__confirm",role:"alert"},Ut={class:"task-delete__actions"},$t={key:2,class:"task-delete__error",role:"alert"},At=Y({__name:"TaskDeleteButton",props:{taskId:{},taskName:{}},emits:["deleted"],setup(e,{emit:l}){const a=e,i=l,s=v(!1),u=v(!1),g=v("");async function b(){u.value=!0,g.value="";try{await z.mutate({mutation:It,variables:{id:a.taskId}}),i("deleted")}catch(f){g.value=Rt(f),s.value=!1}finally{u.value=!1}}return(f,p)=>(r(),d("div",Dt,[s.value?(r(),d("div",Gt,[o("span",null," Удалить «"+C(e.taskName)+"»? Попытки студентов останутся без задачи. Отменить нельзя. ",1),o("div",Ut,[R(t(X),{variant:"danger",size:"sm",loading:u.value,onClick:b},{default:m(()=>[...p[2]||(p[2]=[w(" Удалить ",-1)])]),_:1},8,["loading"]),R(t(X),{size:"sm",disabled:u.value,onClick:p[1]||(p[1]=k=>s.value=!1)},{default:m(()=>[...p[3]||(p[3]=[w("Отмена",-1)])]),_:1},8,["disabled"])])])):(r(),d("button",{key:0,type:"button",class:"task-delete__open",onClick:p[0]||(p[0]=k=>s.value=!0)}," Удалить задачу ")),g.value!==""?(r(),d("p",$t,C(g.value),1)):h("",!0)]))}}),Bt=ee(At,[["__scopeId","data-v-12021542"]]),Ot=Y({__name:"TaskEditLink",props:{taskId:{}},setup(e){return(l,a)=>(r(),T(t($),{class:"task-edit-link",to:{name:"task-edit",params:{id:e.taskId}}},{default:m(()=>[...a[0]||(a[0]=[o("svg",{class:"task-edit-link__icon",viewBox:"0 0 16 16","aria-hidden":"true"},[o("path",{d:"M3 13 L3.6 10.4 L10.8 3.2 L12.8 5.2 L5.6 12.4 Z M9.6 4.4 L11.6 6.4"})],-1),w(" Изменить задачу ",-1)])]),_:1},8,["to"]))}}),Pt=ee(Ot,[["__scopeId","data-v-b3f52bdf"]]),qt={key:0,class:"task-page__message"},zt={key:1,class:"task-page__message task-page__message--error",role:"alert"},Ht={key:2,class:"task-page__message"},Kt=["disabled","aria-busy"],Vt={key:0,viewBox:"0 0 24 24","aria-hidden":"true"},Ft={key:1,viewBox:"0 0 24 24","aria-hidden":"true"},Qt={id:"task-panel-answer",class:"task-page__answer","aria-labelledby":"task-page-answer-title"},Wt={class:"task-page__tools"},Zt={key:1,class:"task-page__divider","aria-hidden":"true"},jt={class:"task-page__check"},Jt={class:"task-page__next-words"},Xt={class:"task-page__next-name"},Yt={key:"error",class:"task-page__check-error",role:"alert"},ea={class:"task-page__check-row"},ta=["aria-busy"],aa={class:"task-page__check-icon","aria-hidden":"true"},sa={key:0,class:"task-page__check-dots"},na={key:1,viewBox:"0 0 24 24"},oa={key:2,viewBox:"0 0 24 24"},la={key:1,class:"task-page__scan","aria-hidden":"true"},ra=1400,ia=600,ua=Y({__name:"TaskPage",setup(e){const l=ct(18),a=Oe(),i=Pe(),{view:s,authorId:u,isUnsupported:g,loading:b,error:f,load:p}=bt(),{checking:k,result:_,error:te,check:he,clear:ae}=wt(),ye=Ie(),{next:B,load:Te}=Nt(),se=y(()=>Ke(ye.user,u.value));function we(){i.push({name:"tasks"})}const E=v(He(!1)),G=v(0),O=v(0),K=v(0),V=v(0),x=v(""),S=v(0),F=v(!1),Q=v(null);let W=0,Z=0;const ne=v(null),{width:Ee}=Ze(ne),M=y(()=>Ct(Ee.value)),L=v("condition"),oe=y(()=>String(a.params.id)),be=y(()=>s.value===null?[]:nt(s.value)),le=y(()=>s.value!==null&&ot(s.value)),re=y(()=>te.value===null?"":mt(te.value)),xe=y(()=>s.value===null?{}:lt(s.value,_.value)),U=y(()=>_.value!==null&&_.value.isCorrect),Ce=y(()=>dt(Math.max(K.value-1,0))),Se=y(()=>{if(_.value===null||_.value.isCorrect)return"";const c=pt(O.value);return c!==""?c:kt(E.value.vertices.length)}),ie=y(()=>k.value?"Проверяю":U.value?"Решено верно":M.value?"Проверить":"Проверить решение");P(oe,c=>{L.value="condition",p(c)},{immediate:!0}),P(s,c=>{if(ue(),c!==null){qe(c.name),Qe({id:c.id,name:c.name});const n=rt(c.id);n!==null&&(E.value=n,G.value=G.value+1)}}),P(E,()=>{ae(),O.value=0}),P(_,c=>{c!==null&&(V.value=V.value+1,c.isCorrect?(s.value!==null&&Te(s.value.id,s.value.category),K.value=K.value+1,j("success"),Q.value!==null&&Q.value.playWave()):j("error"))});function j(c){window.clearTimeout(W),x.value=c,S.value=S.value+1,W=window.setTimeout(()=>{x.value=""},ra)}function ue(){s.value!==null&&(E.value=st(s.value),G.value=G.value+1)}function Me(){ue(),window.clearTimeout(Z),F.value=!0,Z=window.setTimeout(()=>{F.value=!1},ia)}function Le(c){E.value=ze(E.value,c)}function J(){if(!(s.value===null||k.value)){if(L.value="answer",_.value!==null&&!_.value.isCorrect){O.value=O.value+1,j("error");return}he(s.value,E.value)}}function ce(c){c.key==="Enter"&&(c.ctrlKey||c.metaKey)&&(c.preventDefault(),J())}function Ne(c){const n=l[c];return{"--dx":n.dx+"px","--dy":n.dy+"px",width:n.size+"px",height:n.size+"px",animationDelay:n.delay+"ms"}}return Re(()=>{window.addEventListener("keydown",ce)}),De(()=>{window.removeEventListener("keydown",ce),window.clearTimeout(W),window.clearTimeout(Z)}),(c,n)=>(r(),d("main",{ref_key:"root",ref:ne,class:"task-page"},[t(b)?(r(),d("p",qt,[...n[3]||(n[3]=[o("span",{class:"task-page__loader","aria-hidden":"true"},[o("span"),o("span"),o("span")],-1),w(" Загружаю задачу… ",-1)])])):t(f)!==null?(r(),d("div",zt,[o("span",null,C(t(ft)(t(f))),1),t(_t)(t(f))?(r(),T(t($),{key:0,to:{name:"tasks"}},{default:m(()=>[...n[4]||(n[4]=[w("К списку задач",-1)])]),_:1})):(r(),T(t(X),{key:1,size:"sm",onClick:n[0]||(n[0]=N=>t(p)(oe.value))},{default:m(()=>[...n[5]||(n[5]=[w("Повторить",-1)])]),_:1}))])):t(g)?(r(),d("p",Ht," Это задача на написание кода. Такие задачи новый сайт пока не открывает. ")):t(s)!==null?(r(),d("div",{key:3,class:I(["task-page__body",{"task-page__body--tabs":M.value}])},[M.value?(r(),T(t(Je),{key:0,modelValue:L.value,"onUpdate:modelValue":n[1]||(n[1]=N=>L.value=N),class:"task-page__tabs",options:t(xt),label:"Часть задачи"},null,8,["modelValue","options"])):h("",!0),pe(R(t(Ye),{id:"task-panel-condition",view:t(s),hints:be.value,marks:xe.value,checking:t(k),pinned:M.value},{top:m(()=>[R(t($),{class:"task-page__back",to:{name:"tasks"}},{default:m(()=>[...n[6]||(n[6]=[o("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[o("path",{d:"M15 6 L9 12 L15 18"})],-1),w(" Все задачи ",-1)])]),_:1})]),bottom:m(()=>[o("button",{type:"button",class:I(["task-page__side-check",{"task-page__side-check--solved":U.value&&!t(k)}]),disabled:t(k),"aria-busy":t(k),title:"Проверить решение (Ctrl+Enter)",onClick:J},[U.value&&!t(k)?(r(),d("svg",Vt,[...n[7]||(n[7]=[o("path",{d:"M5 12.5 L10 17.5 L19 7"},null,-1)])])):(r(),d("svg",Ft,[...n[8]||(n[8]=[o("circle",{cx:"6",cy:"17",r:"2.5"},null,-1),o("circle",{cx:"12",cy:"7",r:"2.5"},null,-1),o("circle",{cx:"18",cy:"17",r:"2.5"},null,-1),o("path",{d:"M7.3 14.8 L10.7 9.2 M13.3 9.2 L16.7 14.8 M8.5 17 H15.5"},null,-1)])])),w(" "+C(ie.value),1)],10,Kt),se.value?(r(),T(Pt,{key:0,"task-id":t(s).id},null,8,["task-id"])):h("",!0),se.value?(r(),T(Bt,{key:1,"task-id":t(s).id,"task-name":t(s).name,onDeleted:we},null,8,["task-id","task-name"])):h("",!0)]),_:1},8,["view","hints","marks","checking","pinned"]),[[ke,!M.value||L.value==="condition"]]),pe(o("section",Qt,[n[16]||(n[16]=o("h2",{id:"task-page-answer-title",class:"task-page__hidden-title"},"Ваше решение",-1)),(r(),T(t(Xe),{ref_key:"editor",ref:Q,key:G.value,graph:E.value,"onUpdate:graph":n[2]||(n[2]=N=>E.value=N),rules:t(s).rules,hints:!1,class:"task-page__editor"},{tools:m(()=>[o("div",Wt,[le.value?(r(),T(t(je),{key:0,"model-value":E.value.isDirected,label:"Ориентированный","onUpdate:modelValue":Le},null,8,["model-value"])):h("",!0),le.value?(r(),d("span",Zt)):h("",!0),o("button",{type:"button",class:I(["task-page__tool",{"task-page__tool--spin":F.value}]),title:"Вернуть решение к началу",onClick:Me},[...n[9]||(n[9]=[o("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[o("path",{d:"M4 12 A8 8 0 1 0 6.5 6.2"}),o("path",{d:"M4 4 V9 H9"})],-1),w(" Заново ",-1)])],2)])]),actions:m(()=>[o("div",jt,[R(Ue,{name:"task-page-card",mode:"out-in"},{default:m(()=>[t(_)!==null?(r(),T(t(at),{key:V.value,class:"task-page__result",result:t(_),"success-title":Ce.value,note:Se.value,closable:"",onClose:t(ae)},Ge({_:2},[t(_).isCorrect?{name:"actions",fn:m(()=>[t(B)!==null?(r(),T(t($),{key:0,class:"task-page__next",to:{name:"task",params:{id:t(B).id}},title:t(B).name},{default:m(()=>[o("span",Jt,[n[10]||(n[10]=o("span",{class:"task-page__next-label"},"Следующая задача",-1)),o("span",Xt,C(t(B).name),1)]),n[11]||(n[11]=o("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[o("path",{d:"M5 12 H19 M13 6 L19 12 L13 18"})],-1))]),_:1},8,["to","title"])):h("",!0),R(t($),{class:"task-page__to-list",to:{name:"tasks"}},{default:m(()=>[...n[12]||(n[12]=[w(" К списку задач ",-1)])]),_:1})]),key:"0"}:void 0]),1032,["result","success-title","note","onClose"])):re.value!==""?(r(),d("div",Yt,C(re.value),1)):h("",!0)]),_:1}),o("div",ea,[x.value==="success"?(r(),d("span",{key:S.value,class:"task-page__sparks","aria-hidden":"true"},[(r(!0),d($e,null,Ae(t(l),(N,de)=>(r(),d("span",{key:de,class:I(["task-page__spark","task-page__spark--"+N.color]),style:Be(Ne(de))},null,6))),128))])):h("",!0),o("button",{type:"button",class:I(["task-page__check-button",{"task-page__check-button--busy":t(k),"task-page__check-button--solved":U.value&&!t(k),"task-page__check-button--shake-a":x.value==="error"&&S.value%2===0,"task-page__check-button--shake-b":x.value==="error"&&S.value%2===1}]),"aria-busy":t(k),title:"Проверить решение (Ctrl+Enter)",onClick:J},[o("span",aa,[t(k)?(r(),d("span",sa,[...n[13]||(n[13]=[o("span",null,null,-1),o("span",null,null,-1),o("span",null,null,-1)])])):U.value?(r(),d("svg",na,[...n[14]||(n[14]=[o("path",{d:"M5 12.5 L10 17.5 L19 7"},null,-1)])])):(r(),d("svg",oa,[...n[15]||(n[15]=[o("circle",{cx:"6",cy:"17",r:"2.5"},null,-1),o("circle",{cx:"12",cy:"7",r:"2.5"},null,-1),o("circle",{cx:"18",cy:"17",r:"2.5"},null,-1),o("path",{d:"M7.3 14.8 L10.7 9.2 M13.3 9.2 L16.7 14.8 M8.5 17 H15.5"},null,-1)])]))]),w(" "+C(ie.value),1)],10,ta)])])]),_:1},8,["graph","rules"])),x.value!==""?(r(),d("div",{key:"flash-"+S.value,class:I(["task-page__flash","task-page__flash--"+x.value]),"aria-hidden":"true"},null,2)):h("",!0),t(k)?(r(),d("div",la)):h("",!0)],512),[[ke,!M.value||L.value==="answer"]])],2)):h("",!0),t(s)!==null?(r(),T(t(Fe),{key:4,id:"task",steps:t(Ve),delay:1200},null,8,["steps"])):h("",!0)],512))}}),Ra=ee(ua,[["__scopeId","data-v-b2dc8c39"]]);export{Ra as default};
