import{K as S,A as P,L as O,M as G,r as v,d as J,c as d,a as o,t as C,b as L,f as a,U as j,w as m,e as y,j as h,o as r,_ as X,p as x,R as D,g as be,i as U,B as Ce,n as Me,x as R,m as w,k as Le,T as Se,F as Ne,y as Ie,D as Re,q as De,u as Ge}from"./index-NQoJd2AI.js";import{s as $e,c as Be}from"./GraphRulesForm.vue_vue_type_style_index_0_scoped_e6436179_lang-CLCeLtnP.js";import{c as Ae}from"./taskAccess-CzjBTuDa.js";import{T as Ue,G as Pe}from"./GuidedTour-C35_Wamr.js";import{a as Oe}from"./recentTasks-BRs1sGTr.js";import{U as qe}from"./UiCheckbox-C6qGEpMN.js";import{G as He}from"./GraphEditor-BdZa_PIV.js";import{T as ze}from"./TaskCondition-y3EMyST6.js";import{t as Ke,a as Fe,C as Qe,s as Ve,b as We,c as Ze,d as je}from"./taskView-CsO3HhAb.js";import"./getSolutionGraph-Ca6omy4K.js";import{t as Je}from"./answerHandoff-DRIW9pck.js";import{c as ue}from"./createId-UFxoC52X.js";import{t as ce}from"./backendFormat-D20gX5Cu.js";import"./tourRequests-B0EgEvz_.js";import"./UiTooltip-DQzKWi-t.js";import"./GraphCanvas-Bo_IPquf.js";import"./UiTextField-C9XNbW1X.js";import"./downloadBlob-CiOTTWno.js";import"./graphImage-D6M5OQ__.js";import"./graphFile-MBVqt3nT.js";const Xe=4,de=["Верно!","В точку!","Граф сошёлся!"],pe=["Решение то же — и результат тот же. Попробуйте что-нибудь поменять.","Проверка не устала, просто решение не изменилось 🙂","Если нажимать сильнее, результат всё равно не поменяется.","Вершины переглянулись и промолчали."],Ye="Пустой граф — смелое решение, но, похоже, не то.";function et(e){const l=[];for(let t=0;t<e;t++){const i=Math.PI+Math.PI*(t+.5)/e,s=70+t*37%60;l.push({dx:Math.round(Math.cos(i)*s),dy:Math.round(Math.sin(i)*s),delay:t%4*40,color:t%Xe,size:6+t%3*2})}return l}function tt(e){return de[e%de.length]}function at(e){return e<1?"":pe[(e-1)%pe.length]}function st(e){return e===0?Ye:""}function nt(e){const t=(e instanceof S?e.graphQLErrors[0]:void 0)?.extensions?.code;return typeof t=="string"&&t.trim()||q(e)}function q(e){if(!(e instanceof S))return"";const l=e.graphQLErrors[0];if(l===void 0)return"";const t=l.extensions?.classification;return typeof t=="string"?t:""}function ke(e){return e instanceof S&&!!e.networkError}function ot(e){return ke(e)?"Нет связи с сервером.":q(e)==="NOT_FOUND"?"Такой задачи нет. Возможно, её удалили.":"Не получилось загрузить задачу."}function lt(e){return q(e)==="NOT_FOUND"}function rt(e){if(ke(e))return"Нет связи с сервером. Решение осталось на месте, попробуйте ещё раз.";const l=q(e);if(l==="UNAUTHORIZED")return"Войдите, чтобы проверить решение.";const t=e instanceof S?e.graphQLErrors[0]?.message:void 0;if(l==="BAD_REQUEST"&&t)return`Сервер не принял решение: ${t}`;const i="Не получилось проверить решение, попробуйте ещё раз.",s=nt(e);return s?`${i} Код ошибки: ${s}`:i}function it(e,l){const t=l instanceof S?l:null,i=t?.networkError;console.warn("Ошибка проверки решения (solveTaskGraph)",{taskId:e,errorName:l instanceof Error?l.name:void 0,networkError:i?.name,httpStatus:i&&"statusCode"in i?i.statusCode:void 0,graphqlErrors:t?.graphQLErrors.map(({extensions:s,path:u})=>({classification:s?.classification,code:s?.code,path:u}))})}const ut=P(`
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
`);function ct(e){for(const l of e.checks)if(l.pluginType==="GRAPH_NEW_GRAPH")return!0;return!1}function dt(e,l){const t=[];return e.graph!==null&&ct(e)&&t.push(ce(e.graph,ue())),t.push(ce(l,ue())),t}function pt(){const e=v(!1),l=G(null),t=G(null);async function i(u,g){e.value=!0,l.value=null,t.value=null;try{const{data:E}=await O.mutate({mutation:ut,variables:{solution:{taskId:u.id,graphs:dt(u,g)}}}),f=E?.solveTaskGraph;if(!f){const p=new Error("Пустой ответ сервера");throw p.name="EmptySolveResponseError",p}l.value=Ke(f.isCorrect,f.pluginResults??[],u)}catch(E){t.value=E}finally{e.value=!1,t.value!==null&&it(u.id,t.value)}}function s(){l.value=null,t.value=null}return{checking:e,result:l,error:t,check:i,clear:s}}const kt=P(`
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
`);function vt(){const e=G(null),l=v(""),t=v(!1),i=v(!1),s=G(null);let u=0;async function g(E){u=u+1;const f=u;i.value=!0,s.value=null,e.value=null,l.value="",t.value=!1;try{const{data:p}=await O.query({query:kt,variables:{id:E},fetchPolicy:"network-only"});if(f!==u)return;const k=p.getTask;l.value=k.author?k.author.id:"";const _=Fe(k);_===null?t.value=!0:e.value=_}catch(p){f===u&&(s.value=p)}finally{f===u&&(i.value=!1)}}return{view:e,authorId:l,isUnsupported:t,loading:i,error:s,load:g}}const ft=P(`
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
`);function _t(e,l,t){const i=[];for(const u of e)u.id!==l&&i.push(u);if(i.length===0)return null;const s=Math.min(Math.floor(t*i.length),i.length-1);return i[s]}const mt=30;function gt(){const e=G(null);async function l(t,i){e.value=null;try{const{data:s}=await O.query({query:ft,variables:{category:i.trim()===""?null:i.trim(),pageSize:mt}}),u=[];for(const g of s.getAllTasks.items??[])u.push({id:g.id,name:g.name});e.value=_t(u,t,Math.random())}catch{e.value=null}}return{next:e,load:l}}const ht=P(`
  mutation DeleteTask($id: ID!) {
    deleteTask(id: $id)
  }
`);function yt(e){if(!(e instanceof S))return"Не получилось удалить задачу. Попробуйте позже.";if(e.networkError)return"Нет связи с сервером. Задача не удалена.";const l=e.graphQLErrors[0],t=l===void 0?"":l.extensions?.classification;return t==="FORBIDDEN"?"Удалить задачу может только её автор или администратор.":t==="NOT_FOUND"?"Задачи уже нет — возможно, её удалили раньше.":"Не получилось удалить задачу. Попробуйте позже."}const Tt={class:"task-delete"},wt={key:1,class:"task-delete__confirm",role:"alert"},xt={class:"task-delete__actions"},Et={key:2,class:"task-delete__error",role:"alert"},bt=J({__name:"TaskDeleteButton",props:{taskId:{},taskName:{}},emits:["deleted"],setup(e,{emit:l}){const t=e,i=l,s=v(!1),u=v(!1),g=v("");async function E(){u.value=!0,g.value="";try{await O.mutate({mutation:ht,variables:{id:t.taskId}}),i("deleted")}catch(f){g.value=yt(f),s.value=!1}finally{u.value=!1}}return(f,p)=>(r(),d("div",Tt,[s.value?(r(),d("div",wt,[o("span",null," Удалить «"+C(e.taskName)+"»? Попытки студентов останутся без задачи. Отменить нельзя. ",1),o("div",xt,[L(a(j),{variant:"danger",size:"sm",loading:u.value,onClick:E},{default:m(()=>[...p[2]||(p[2]=[y(" Удалить ",-1)])]),_:1},8,["loading"]),L(a(j),{size:"sm",disabled:u.value,onClick:p[1]||(p[1]=k=>s.value=!1)},{default:m(()=>[...p[3]||(p[3]=[y("Отмена",-1)])]),_:1},8,["disabled"])])])):(r(),d("button",{key:0,type:"button",class:"task-delete__open",onClick:p[0]||(p[0]=k=>s.value=!0)}," Удалить задачу ")),g.value!==""?(r(),d("p",Et,C(g.value),1)):h("",!0)]))}}),Ct=X(bt,[["__scopeId","data-v-12021542"]]),Mt=J({__name:"TaskEditLink",props:{taskId:{}},setup(e){return(l,t)=>(r(),x(a(D),{class:"task-edit-link",to:{name:"task-edit",params:{id:e.taskId}}},{default:m(()=>[...t[0]||(t[0]=[o("svg",{class:"task-edit-link__icon",viewBox:"0 0 16 16","aria-hidden":"true"},[o("path",{d:"M3 13 L3.6 10.4 L10.8 3.2 L12.8 5.2 L5.6 12.4 Z M9.6 4.4 L11.6 6.4"})],-1),y(" Изменить задачу ",-1)])]),_:1},8,["to"]))}}),Lt=X(Mt,[["__scopeId","data-v-b3f52bdf"]]),St={class:"task-page"},Nt={key:0,class:"task-page__message"},It={key:1,class:"task-page__message task-page__message--error",role:"alert"},Rt={key:2,class:"task-page__message"},Dt={key:3,class:"task-page__body"},Gt=["disabled","aria-busy"],$t={key:0,viewBox:"0 0 24 24","aria-hidden":"true"},Bt={key:1,viewBox:"0 0 24 24","aria-hidden":"true"},At={class:"task-page__answer","aria-labelledby":"task-page-answer-title"},Ut={class:"task-page__tools"},Pt={key:1,class:"task-page__divider","aria-hidden":"true"},Ot={class:"task-page__check"},qt={class:"task-page__next-words"},Ht={class:"task-page__next-name"},zt={key:"error",class:"task-page__check-error",role:"alert"},Kt={class:"task-page__check-row"},Ft=["aria-busy"],Qt={class:"task-page__check-icon","aria-hidden":"true"},Vt={key:0,class:"task-page__check-dots"},Wt={key:1,viewBox:"0 0 24 24"},Zt={key:2,viewBox:"0 0 24 24"},jt={key:1,class:"task-page__scan","aria-hidden":"true"},Jt=1400,Xt=600,Yt=J({__name:"TaskPage",setup(e){const l=et(18),t=De(),i=Ge(),{view:s,authorId:u,isUnsupported:g,loading:E,error:f,load:p}=vt(),{checking:k,result:_,error:Y,check:ve,clear:ee}=pt(),fe=be(),{next:$,load:_e}=gt(),te=w(()=>Ae(fe.user,u.value));function me(){i.push({name:"tasks"})}const T=v(Be(!1)),N=v(0),B=v(0),H=v(0),z=v(0),b=v(""),M=v(0),K=v(!1),F=v(null);let Q=0,V=0;const ae=w(()=>String(t.params.id)),ge=w(()=>s.value===null?[]:We(s.value)),se=w(()=>s.value!==null&&Ze(s.value)),ne=w(()=>Y.value===null?"":rt(Y.value)),he=w(()=>s.value===null?{}:je(s.value,_.value)),I=w(()=>_.value!==null&&_.value.isCorrect),ye=w(()=>tt(Math.max(H.value-1,0))),Te=w(()=>{if(_.value===null||_.value.isCorrect)return"";const c=at(B.value);return c!==""?c:st(T.value.vertices.length)}),oe=w(()=>k.value?"Проверяю":I.value?"Решено верно":"Проверить решение");U(ae,c=>p(c),{immediate:!0}),U(s,c=>{if(le(),c!==null){Oe({id:c.id,name:c.name});const n=Je(c.id);n!==null&&(T.value=n,N.value=N.value+1)}}),U(T,()=>{ee(),B.value=0}),U(_,c=>{c!==null&&(z.value=z.value+1,c.isCorrect?(s.value!==null&&_e(s.value.id,s.value.category),H.value=H.value+1,W("success"),F.value!==null&&F.value.playWave()):W("error"))});function W(c){window.clearTimeout(Q),b.value=c,M.value=M.value+1,Q=window.setTimeout(()=>{b.value=""},Jt)}function le(){s.value!==null&&(T.value=Ve(s.value),N.value=N.value+1)}function we(){le(),window.clearTimeout(V),K.value=!0,V=window.setTimeout(()=>{K.value=!1},Xt)}function xe(c){T.value=$e(T.value,c)}function Z(){if(!(s.value===null||k.value)){if(_.value!==null&&!_.value.isCorrect){B.value=B.value+1,W("error");return}ve(s.value,T.value)}}function re(c){c.key==="Enter"&&(c.ctrlKey||c.metaKey)&&(c.preventDefault(),Z())}function Ee(c){const n=l[c];return{"--dx":n.dx+"px","--dy":n.dy+"px",width:n.size+"px",height:n.size+"px",animationDelay:n.delay+"ms"}}return Ce(()=>{window.addEventListener("keydown",re)}),Me(()=>{window.removeEventListener("keydown",re),window.clearTimeout(Q),window.clearTimeout(V)}),(c,n)=>(r(),d("main",St,[a(E)?(r(),d("p",Nt,[...n[2]||(n[2]=[o("span",{class:"task-page__loader","aria-hidden":"true"},[o("span"),o("span"),o("span")],-1),y(" Загружаю задачу… ",-1)])])):a(f)!==null?(r(),d("div",It,[o("span",null,C(a(ot)(a(f))),1),a(lt)(a(f))?(r(),x(a(D),{key:0,to:{name:"tasks"}},{default:m(()=>[...n[3]||(n[3]=[y("К списку задач",-1)])]),_:1})):(r(),x(a(j),{key:1,size:"sm",onClick:n[0]||(n[0]=A=>a(p)(ae.value))},{default:m(()=>[...n[4]||(n[4]=[y("Повторить",-1)])]),_:1}))])):a(g)?(r(),d("p",Rt," Это задача на написание кода. Такие задачи новый сайт пока не открывает. ")):a(s)!==null?(r(),d("div",Dt,[L(a(ze),{view:a(s),hints:ge.value,marks:he.value,checking:a(k)},{top:m(()=>[L(a(D),{class:"task-page__back",to:{name:"tasks"}},{default:m(()=>[...n[5]||(n[5]=[o("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[o("path",{d:"M15 6 L9 12 L15 18"})],-1),y(" Все задачи ",-1)])]),_:1})]),bottom:m(()=>[o("button",{type:"button",class:R(["task-page__side-check",{"task-page__side-check--solved":I.value&&!a(k)}]),disabled:a(k),"aria-busy":a(k),title:"Проверить решение (Ctrl+Enter)",onClick:Z},[I.value&&!a(k)?(r(),d("svg",$t,[...n[6]||(n[6]=[o("path",{d:"M5 12.5 L10 17.5 L19 7"},null,-1)])])):(r(),d("svg",Bt,[...n[7]||(n[7]=[o("circle",{cx:"6",cy:"17",r:"2.5"},null,-1),o("circle",{cx:"12",cy:"7",r:"2.5"},null,-1),o("circle",{cx:"18",cy:"17",r:"2.5"},null,-1),o("path",{d:"M7.3 14.8 L10.7 9.2 M13.3 9.2 L16.7 14.8 M8.5 17 H15.5"},null,-1)])])),y(" "+C(oe.value),1)],10,Gt),te.value?(r(),x(Lt,{key:0,"task-id":a(s).id},null,8,["task-id"])):h("",!0),te.value?(r(),x(Ct,{key:1,"task-id":a(s).id,"task-name":a(s).name,onDeleted:me},null,8,["task-id","task-name"])):h("",!0)]),_:1},8,["view","hints","marks","checking"]),o("section",At,[n[15]||(n[15]=o("h2",{id:"task-page-answer-title",class:"task-page__hidden-title"},"Ваше решение",-1)),(r(),x(a(He),{ref_key:"editor",ref:F,key:N.value,graph:T.value,"onUpdate:graph":n[1]||(n[1]=A=>T.value=A),rules:a(s).rules,hints:!1,class:"task-page__editor"},{tools:m(()=>[o("div",Ut,[se.value?(r(),x(a(qe),{key:0,"model-value":T.value.isDirected,label:"Ориентированный","onUpdate:modelValue":xe},null,8,["model-value"])):h("",!0),se.value?(r(),d("span",Pt)):h("",!0),o("button",{type:"button",class:R(["task-page__tool",{"task-page__tool--spin":K.value}]),title:"Вернуть решение к началу",onClick:we},[...n[8]||(n[8]=[o("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[o("path",{d:"M4 12 A8 8 0 1 0 6.5 6.2"}),o("path",{d:"M4 4 V9 H9"})],-1),y(" Заново ",-1)])],2)])]),actions:m(()=>[o("div",Ot,[L(Se,{name:"task-page-card",mode:"out-in"},{default:m(()=>[a(_)!==null?(r(),x(a(Qe),{key:z.value,class:"task-page__result",result:a(_),"success-title":ye.value,note:Te.value,closable:"",onClose:a(ee)},Le({_:2},[a(_).isCorrect?{name:"actions",fn:m(()=>[a($)!==null?(r(),x(a(D),{key:0,class:"task-page__next",to:{name:"task",params:{id:a($).id}},title:a($).name},{default:m(()=>[o("span",qt,[n[9]||(n[9]=o("span",{class:"task-page__next-label"},"Следующая задача",-1)),o("span",Ht,C(a($).name),1)]),n[10]||(n[10]=o("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[o("path",{d:"M5 12 H19 M13 6 L19 12 L13 18"})],-1))]),_:1},8,["to","title"])):h("",!0),L(a(D),{class:"task-page__to-list",to:{name:"tasks"}},{default:m(()=>[...n[11]||(n[11]=[y(" К списку задач ",-1)])]),_:1})]),key:"0"}:void 0]),1032,["result","success-title","note","onClose"])):ne.value!==""?(r(),d("div",zt,C(ne.value),1)):h("",!0)]),_:1}),o("div",Kt,[b.value==="success"?(r(),d("span",{key:M.value,class:"task-page__sparks","aria-hidden":"true"},[(r(!0),d(Ne,null,Ie(a(l),(A,ie)=>(r(),d("span",{key:ie,class:R(["task-page__spark","task-page__spark--"+A.color]),style:Re(Ee(ie))},null,6))),128))])):h("",!0),o("button",{type:"button",class:R(["task-page__check-button",{"task-page__check-button--busy":a(k),"task-page__check-button--solved":I.value&&!a(k),"task-page__check-button--shake-a":b.value==="error"&&M.value%2===0,"task-page__check-button--shake-b":b.value==="error"&&M.value%2===1}]),"aria-busy":a(k),title:"Проверить решение (Ctrl+Enter)",onClick:Z},[o("span",Qt,[a(k)?(r(),d("span",Vt,[...n[12]||(n[12]=[o("span",null,null,-1),o("span",null,null,-1),o("span",null,null,-1)])])):I.value?(r(),d("svg",Wt,[...n[13]||(n[13]=[o("path",{d:"M5 12.5 L10 17.5 L19 7"},null,-1)])])):(r(),d("svg",Zt,[...n[14]||(n[14]=[o("circle",{cx:"6",cy:"17",r:"2.5"},null,-1),o("circle",{cx:"12",cy:"7",r:"2.5"},null,-1),o("circle",{cx:"18",cy:"17",r:"2.5"},null,-1),o("path",{d:"M7.3 14.8 L10.7 9.2 M13.3 9.2 L16.7 14.8 M8.5 17 H15.5"},null,-1)])]))]),y(" "+C(oe.value),1)],10,Ft)])])]),_:1},8,["graph","rules"])),b.value!==""?(r(),d("div",{key:"flash-"+M.value,class:R(["task-page__flash","task-page__flash--"+b.value]),"aria-hidden":"true"},null,2)):h("",!0),a(k)?(r(),d("div",jt)):h("",!0)])])):h("",!0),a(s)!==null?(r(),x(a(Pe),{key:4,id:"task",steps:a(Ue),delay:1200},null,8,["steps"])):h("",!0)]))}}),ya=X(Yt,[["__scopeId","data-v-99e42427"]]);export{ya as default};
