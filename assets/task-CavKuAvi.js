import{S as D,A as q,W as z,V as $,r as v,d as Y,c as d,a as l,t as C,b as R,f as t,U as P,w as _,e as w,j as h,o as r,_ as ee,p as T,R as X,g as Ie,i as O,B as Re,n as De,x as I,I as pe,O as ke,m as y,k as Ge,T as Ue,F as $e,y as Ae,D as Be,q as Oe,u as Pe,X as qe}from"./index-DXF-aFNo.js";import{s as ze,c as He}from"./GraphRulesForm.vue_vue_type_style_index_0_scoped_e6436179_lang-DmaunKp-.js";import{c as Ve}from"./taskAccess-CzjBTuDa.js";import{T as Ke,G as Fe}from"./GuidedTour-YSuJs7fk.js";import{a as Qe}from"./recentTasks-BRs1sGTr.js";import{T as We,u as Ze}from"./useElementSize-DU2hE8AA.js";import{U as je}from"./UiBackLink-BIRSRZoe.js";import{U as Je}from"./UiCheckbox-CPN65Gce.js";import{U as Xe}from"./UiSegmented-Cj95TJvk.js";import{G as Ye}from"./GraphEditor-CKb90TkK.js";import{T as et}from"./TaskCondition-BZWc00TU.js";import{t as tt,a as at,C as st,s as nt,b as ot,c as lt,d as rt}from"./taskView-Z9P1NRa3.js";import"./getSolutionGraph-CFcGnjcJ.js";import{t as it}from"./answerHandoff-CVyx2lT6.js";import{c as ve}from"./createId-UFxoC52X.js";import{t as fe}from"./backendFormat-DdN_zDxv.js";import"./tourRequests-BDT8DAEx.js";import"./UiTooltip-CG6n-Pqn.js";import"./GraphCanvas-fDY3Kr6k.js";import"./UiTextField-Bjfi-0hu.js";import"./downloadBlob-CiOTTWno.js";import"./graphImage-Bdei5Xb4.js";import"./graphFile-Cca4X0-M.js";const ut=4,me=["Верно!","В точку!","Граф сошёлся!"],_e=["Решение то же — и результат тот же. Попробуйте что-нибудь поменять.","Проверка не устала, просто решение не изменилось 🙂","Если нажимать сильнее, результат всё равно не поменяется.","Вершины переглянулись и промолчали."],ct="Пустой граф — смелое решение, но, похоже, не то.";function dt(e){const o=[];for(let a=0;a<e;a++){const i=Math.PI+Math.PI*(a+.5)/e,s=70+a*37%60;o.push({dx:Math.round(Math.cos(i)*s),dy:Math.round(Math.sin(i)*s),delay:a%4*40,color:a%ut,size:6+a%3*2})}return o}function pt(e){return me[e%me.length]}function kt(e){return e<1?"":_e[(e-1)%_e.length]}function vt(e){return e===0?ct:""}function ft(e){const a=(e instanceof D?e.graphQLErrors[0]:void 0)?.extensions?.code;return typeof a=="string"&&a.trim()||H(e)}function H(e){if(!(e instanceof D))return"";const o=e.graphQLErrors[0];if(o===void 0)return"";const a=o.extensions?.classification;return typeof a=="string"?a:""}function ge(e){return e instanceof D&&!!e.networkError}function mt(e){return ge(e)?"Нет связи с сервером.":H(e)==="NOT_FOUND"?"Такой задачи нет. Возможно, её удалили.":"Не получилось загрузить задачу."}function _t(e){return H(e)==="NOT_FOUND"}function gt(e){if(ge(e))return"Нет связи с сервером. Решение осталось на месте, попробуйте ещё раз.";const o=H(e);if(o==="UNAUTHORIZED")return"Войдите, чтобы проверить решение.";const a=e instanceof D?e.graphQLErrors[0]?.message:void 0;if(o==="BAD_REQUEST"&&a)return`Сервер не принял решение: ${a}`;const i="Не получилось проверить решение, попробуйте ещё раз.",s=ft(e);return s?`${i} Код ошибки: ${s}`:i}function ht(e,o){const a=o instanceof D?o:null,i=a?.networkError;console.warn("Ошибка проверки решения (solveTaskGraph)",{taskId:e,errorName:o instanceof Error?o.name:void 0,networkError:i?.name,httpStatus:i&&"statusCode"in i?i.statusCode:void 0,graphqlErrors:a?.graphQLErrors.map(({extensions:s,path:u})=>({classification:s?.classification,code:s?.code,path:u}))})}const yt=q(`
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
`);function Tt(e){for(const o of e.checks)if(o.pluginType==="GRAPH_NEW_GRAPH")return!0;return!1}function wt(e,o){const a=[];return e.graph!==null&&Tt(e)&&a.push(fe(e.graph,ve())),a.push(fe(o,ve())),a}function Et(){const e=v(!1),o=$(null),a=$(null);async function i(u,g){e.value=!0,o.value=null,a.value=null;try{const{data:b}=await z.mutate({mutation:yt,variables:{solution:{taskId:u.id,graphs:wt(u,g)}}}),f=b?.solveTaskGraph;if(!f){const p=new Error("Пустой ответ сервера");throw p.name="EmptySolveResponseError",p}o.value=tt(f.isCorrect,f.pluginResults??[],u)}catch(b){a.value=b}finally{e.value=!1,a.value!==null&&ht(u.id,a.value)}}function s(){o.value=null,a.value=null}return{checking:e,result:o,error:a,check:i,clear:s}}const bt=q(`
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
`);function xt(){const e=$(null),o=v(""),a=v(!1),i=v(!1),s=$(null);let u=0;async function g(b){u=u+1;const f=u;i.value=!0,s.value=null,e.value=null,o.value="",a.value=!1;try{const{data:p}=await z.query({query:bt,variables:{id:b},fetchPolicy:"network-only"});if(f!==u)return;const k=p.getTask;o.value=k.author?k.author.id:"";const m=at(k);m===null?a.value=!0:e.value=m}catch(p){f===u&&(s.value=p)}finally{f===u&&(i.value=!1)}}return{view:e,authorId:o,isUnsupported:a,loading:i,error:s,load:g}}const Ct=[{value:"condition",label:"Условие"},{value:"answer",label:"Решение"}];function St(e){return e>0&&e<We}const Mt=q(`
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
`);function Lt(e,o,a){const i=[];for(const u of e)u.id!==o&&i.push(u);if(i.length===0)return null;const s=Math.min(Math.floor(a*i.length),i.length-1);return i[s]}const Nt=30;function It(){const e=$(null);async function o(a,i){e.value=null;try{const{data:s}=await z.query({query:Mt,variables:{category:i.trim()===""?null:i.trim(),pageSize:Nt}}),u=[];for(const g of s.getAllTasks.items??[])u.push({id:g.id,name:g.name});e.value=Lt(u,a,Math.random())}catch{e.value=null}}return{next:e,load:o}}const Rt=q(`
  mutation DeleteTask($id: ID!) {
    deleteTask(id: $id)
  }
`);function Dt(e){if(!(e instanceof D))return"Не получилось удалить задачу. Попробуйте позже.";if(e.networkError)return"Нет связи с сервером. Задача не удалена.";const o=e.graphQLErrors[0],a=o===void 0?"":o.extensions?.classification;return a==="FORBIDDEN"?"Удалить задачу может только её автор или администратор.":a==="NOT_FOUND"?"Задачи уже нет — возможно, её удалили раньше.":"Не получилось удалить задачу. Попробуйте позже."}const Gt={class:"task-delete"},Ut={key:1,class:"task-delete__confirm",role:"alert"},$t={class:"task-delete__actions"},At={key:2,class:"task-delete__error",role:"alert"},Bt=Y({__name:"TaskDeleteButton",props:{taskId:{},taskName:{}},emits:["deleted"],setup(e,{emit:o}){const a=e,i=o,s=v(!1),u=v(!1),g=v("");async function b(){u.value=!0,g.value="";try{await z.mutate({mutation:Rt,variables:{id:a.taskId}}),i("deleted")}catch(f){g.value=Dt(f),s.value=!1}finally{u.value=!1}}return(f,p)=>(r(),d("div",Gt,[s.value?(r(),d("div",Ut,[l("span",null," Удалить «"+C(e.taskName)+"»? Попытки студентов останутся без задачи. Отменить нельзя. ",1),l("div",$t,[R(t(P),{variant:"danger",size:"sm",loading:u.value,onClick:b},{default:_(()=>[...p[2]||(p[2]=[w(" Удалить ",-1)])]),_:1},8,["loading"]),R(t(P),{size:"sm",disabled:u.value,onClick:p[1]||(p[1]=k=>s.value=!1)},{default:_(()=>[...p[3]||(p[3]=[w("Отмена",-1)])]),_:1},8,["disabled"])])])):(r(),d("button",{key:0,type:"button",class:"task-delete__open",onClick:p[0]||(p[0]=k=>s.value=!0)}," Удалить задачу ")),g.value!==""?(r(),d("p",At,C(g.value),1)):h("",!0)]))}}),Ot=ee(Bt,[["__scopeId","data-v-12021542"]]),Pt=Y({__name:"TaskEditLink",props:{taskId:{}},setup(e){return(o,a)=>(r(),T(t(X),{class:"task-edit-link",to:{name:"task-edit",params:{id:e.taskId}}},{default:_(()=>[...a[0]||(a[0]=[l("svg",{class:"task-edit-link__icon",viewBox:"0 0 16 16","aria-hidden":"true"},[l("path",{d:"M3 13 L3.6 10.4 L10.8 3.2 L12.8 5.2 L5.6 12.4 Z M9.6 4.4 L11.6 6.4"})],-1),w(" Изменить задачу ",-1)])]),_:1},8,["to"]))}}),qt=ee(Pt,[["__scopeId","data-v-b3f52bdf"]]),zt={key:0,class:"task-page__message"},Ht={key:1,class:"task-page__message task-page__message--error",role:"alert"},Vt={key:2,class:"task-page__message"},Kt=["disabled","aria-busy"],Ft={key:0,viewBox:"0 0 24 24","aria-hidden":"true"},Qt={key:1,viewBox:"0 0 24 24","aria-hidden":"true"},Wt={id:"task-panel-answer",class:"task-page__answer","aria-labelledby":"task-page-answer-title"},Zt={class:"task-page__tools"},jt={key:1,class:"task-page__divider","aria-hidden":"true"},Jt={class:"task-page__check"},Xt={class:"task-page__next-words"},Yt={class:"task-page__next-name"},ea={key:"error",class:"task-page__check-error",role:"alert"},ta={class:"task-page__check-row"},aa=["aria-busy"],sa={class:"task-page__check-icon","aria-hidden":"true"},na={key:0,class:"task-page__check-dots"},oa={key:1,viewBox:"0 0 24 24"},la={key:2,viewBox:"0 0 24 24"},ra={key:1,class:"task-page__scan","aria-hidden":"true"},ia=1400,ua=600,ca=Y({__name:"TaskPage",setup(e){const o=dt(18),a=Oe(),i=Pe(),{view:s,authorId:u,isUnsupported:g,loading:b,error:f,load:p}=xt(),{checking:k,result:m,error:te,check:he,clear:ae}=Et(),ye=Ie(),{next:A,load:Te}=It(),se=y(()=>Ve(ye.user,u.value));function we(){i.push({name:"tasks"})}const E=v(He(!1)),G=v(0),B=v(0),V=v(0),K=v(0),x=v(""),S=v(0),F=v(!1),Q=v(null);let W=0,Z=0;const ne=v(null),{width:Ee}=Ze(ne),M=y(()=>St(Ee.value)),L=v("condition"),oe=y(()=>String(a.params.id)),be=y(()=>s.value===null?[]:ot(s.value)),le=y(()=>s.value!==null&&lt(s.value)),re=y(()=>te.value===null?"":gt(te.value)),xe=y(()=>s.value===null?{}:rt(s.value,m.value)),U=y(()=>m.value!==null&&m.value.isCorrect),Ce=y(()=>pt(Math.max(V.value-1,0))),Se=y(()=>{if(m.value===null||m.value.isCorrect)return"";const c=kt(B.value);return c!==""?c:vt(E.value.vertices.length)}),ie=y(()=>k.value?"Проверяю":U.value?"Решено верно":M.value?"Проверить":"Проверить решение");O(oe,c=>{L.value="condition",p(c)},{immediate:!0}),O(s,c=>{if(ue(),c!==null){qe(c.name),Qe({id:c.id,name:c.name});const n=it(c.id);n!==null&&(E.value=n,G.value=G.value+1)}}),O(E,()=>{ae(),B.value=0}),O(m,c=>{c!==null&&(K.value=K.value+1,c.isCorrect?(s.value!==null&&Te(s.value.id,s.value.category),V.value=V.value+1,j("success"),Q.value!==null&&Q.value.playWave()):j("error"))});function j(c){window.clearTimeout(W),x.value=c,S.value=S.value+1,W=window.setTimeout(()=>{x.value=""},ia)}function ue(){s.value!==null&&(E.value=nt(s.value),G.value=G.value+1)}function Me(){ue(),window.clearTimeout(Z),F.value=!0,Z=window.setTimeout(()=>{F.value=!1},ua)}function Le(c){E.value=ze(E.value,c)}function J(){if(!(s.value===null||k.value)){if(L.value="answer",m.value!==null&&!m.value.isCorrect){B.value=B.value+1,j("error");return}he(s.value,E.value)}}function ce(c){c.key==="Enter"&&(c.ctrlKey||c.metaKey)&&(c.preventDefault(),J())}function Ne(c){const n=o[c];return{"--dx":n.dx+"px","--dy":n.dy+"px",width:n.size+"px",height:n.size+"px",animationDelay:n.delay+"ms"}}return Re(()=>{window.addEventListener("keydown",ce)}),De(()=>{window.removeEventListener("keydown",ce),window.clearTimeout(W),window.clearTimeout(Z)}),(c,n)=>(r(),d("main",{ref_key:"root",ref:ne,class:"task-page"},[t(b)?(r(),d("p",zt,[...n[3]||(n[3]=[l("span",{class:"task-page__loader","aria-hidden":"true"},[l("span"),l("span"),l("span")],-1),w(" Загружаю задачу… ",-1)])])):t(f)!==null?(r(),d("div",Ht,[l("span",null,C(t(mt)(t(f))),1),t(_t)(t(f))?(r(),T(t(P),{key:0,size:"sm",to:{name:"tasks"}},{default:_(()=>[...n[4]||(n[4]=[w("К списку задач",-1)])]),_:1})):(r(),T(t(P),{key:1,size:"sm",onClick:n[0]||(n[0]=N=>t(p)(oe.value))},{default:_(()=>[...n[5]||(n[5]=[w("Повторить",-1)])]),_:1}))])):t(g)?(r(),d("p",Vt," Это задача на написание кода. Такие задачи новый сайт пока не открывает. ")):t(s)!==null?(r(),d("div",{key:3,class:I(["task-page__body",{"task-page__body--tabs":M.value}])},[M.value?(r(),T(t(Xe),{key:0,modelValue:L.value,"onUpdate:modelValue":n[1]||(n[1]=N=>L.value=N),class:"task-page__tabs",options:t(Ct),label:"Часть задачи"},null,8,["modelValue","options"])):h("",!0),pe(R(t(et),{id:"task-panel-condition",view:t(s),hints:be.value,marks:xe.value,checking:t(k),pinned:M.value},{top:_(()=>[R(t(je),{to:{name:"tasks"}},{default:_(()=>[...n[6]||(n[6]=[w("Все задачи",-1)])]),_:1})]),bottom:_(()=>[l("button",{type:"button",class:I(["task-page__side-check",{"task-page__side-check--solved":U.value&&!t(k)}]),disabled:t(k),"aria-busy":t(k),title:"Проверить решение (Ctrl+Enter)",onClick:J},[U.value&&!t(k)?(r(),d("svg",Ft,[...n[7]||(n[7]=[l("path",{d:"M5 12.5 L10 17.5 L19 7"},null,-1)])])):(r(),d("svg",Qt,[...n[8]||(n[8]=[l("circle",{cx:"6",cy:"17",r:"2.5"},null,-1),l("circle",{cx:"12",cy:"7",r:"2.5"},null,-1),l("circle",{cx:"18",cy:"17",r:"2.5"},null,-1),l("path",{d:"M7.3 14.8 L10.7 9.2 M13.3 9.2 L16.7 14.8 M8.5 17 H15.5"},null,-1)])])),w(" "+C(ie.value),1)],10,Kt),se.value?(r(),T(qt,{key:0,"task-id":t(s).id},null,8,["task-id"])):h("",!0),se.value?(r(),T(Ot,{key:1,"task-id":t(s).id,"task-name":t(s).name,onDeleted:we},null,8,["task-id","task-name"])):h("",!0)]),_:1},8,["view","hints","marks","checking","pinned"]),[[ke,!M.value||L.value==="condition"]]),pe(l("section",Wt,[n[16]||(n[16]=l("h2",{id:"task-page-answer-title",class:"task-page__hidden-title"},"Ваше решение",-1)),(r(),T(t(Ye),{ref_key:"editor",ref:Q,key:G.value,graph:E.value,"onUpdate:graph":n[2]||(n[2]=N=>E.value=N),rules:t(s).rules,hints:!1,class:"task-page__editor"},{tools:_(()=>[l("div",Zt,[le.value?(r(),T(t(Je),{key:0,"model-value":E.value.isDirected,label:"Ориентированный","onUpdate:modelValue":Le},null,8,["model-value"])):h("",!0),le.value?(r(),d("span",jt)):h("",!0),l("button",{type:"button",class:I(["task-page__tool",{"task-page__tool--spin":F.value}]),title:"Вернуть решение к началу",onClick:Me},[...n[9]||(n[9]=[l("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[l("path",{d:"M4 12 A8 8 0 1 0 6.5 6.2"}),l("path",{d:"M4 4 V9 H9"})],-1),w(" Заново ",-1)])],2)])]),actions:_(()=>[l("div",Jt,[R(Ue,{name:"task-page-card",mode:"out-in"},{default:_(()=>[t(m)!==null?(r(),T(t(st),{key:K.value,class:"task-page__result",result:t(m),"success-title":Ce.value,note:Se.value,closable:"",onClose:t(ae)},Ge({_:2},[t(m).isCorrect?{name:"actions",fn:_(()=>[t(A)!==null?(r(),T(t(X),{key:0,class:"task-page__next",to:{name:"task",params:{id:t(A).id}},title:t(A).name},{default:_(()=>[l("span",Xt,[n[10]||(n[10]=l("span",{class:"task-page__next-label"},"Следующая задача",-1)),l("span",Yt,C(t(A).name),1)]),n[11]||(n[11]=l("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[l("path",{d:"M5 12 H19 M13 6 L19 12 L13 18"})],-1))]),_:1},8,["to","title"])):h("",!0),R(t(X),{class:"task-page__to-list",to:{name:"tasks"}},{default:_(()=>[...n[12]||(n[12]=[w(" К списку задач ",-1)])]),_:1})]),key:"0"}:void 0]),1032,["result","success-title","note","onClose"])):re.value!==""?(r(),d("div",ea,C(re.value),1)):h("",!0)]),_:1}),l("div",ta,[x.value==="success"?(r(),d("span",{key:S.value,class:"task-page__sparks","aria-hidden":"true"},[(r(!0),d($e,null,Ae(t(o),(N,de)=>(r(),d("span",{key:de,class:I(["task-page__spark","task-page__spark--"+N.color]),style:Be(Ne(de))},null,6))),128))])):h("",!0),l("button",{type:"button",class:I(["task-page__check-button",{"task-page__check-button--busy":t(k),"task-page__check-button--solved":U.value&&!t(k),"task-page__check-button--shake-a":x.value==="error"&&S.value%2===0,"task-page__check-button--shake-b":x.value==="error"&&S.value%2===1}]),"aria-busy":t(k),title:"Проверить решение (Ctrl+Enter)",onClick:J},[l("span",sa,[t(k)?(r(),d("span",na,[...n[13]||(n[13]=[l("span",null,null,-1),l("span",null,null,-1),l("span",null,null,-1)])])):U.value?(r(),d("svg",oa,[...n[14]||(n[14]=[l("path",{d:"M5 12.5 L10 17.5 L19 7"},null,-1)])])):(r(),d("svg",la,[...n[15]||(n[15]=[l("circle",{cx:"6",cy:"17",r:"2.5"},null,-1),l("circle",{cx:"12",cy:"7",r:"2.5"},null,-1),l("circle",{cx:"18",cy:"17",r:"2.5"},null,-1),l("path",{d:"M7.3 14.8 L10.7 9.2 M13.3 9.2 L16.7 14.8 M8.5 17 H15.5"},null,-1)])]))]),w(" "+C(ie.value),1)],10,aa)])])]),_:1},8,["graph","rules"])),x.value!==""?(r(),d("div",{key:"flash-"+S.value,class:I(["task-page__flash","task-page__flash--"+x.value]),"aria-hidden":"true"},null,2)):h("",!0),t(k)?(r(),d("div",ra)):h("",!0)],512),[[ke,!M.value||L.value==="answer"]])],2)):h("",!0),t(s)!==null?(r(),T(t(Fe),{key:4,id:"task",steps:t(Ke),delay:1200},null,8,["steps"])):h("",!0)],512))}}),Ga=ee(ca,[["__scopeId","data-v-abad6a32"]]);export{Ga as default};
