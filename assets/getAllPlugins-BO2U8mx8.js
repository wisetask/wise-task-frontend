import{A as s}from"./index-owuaj2La.js";const o="application/x-wise-task-plugin",u="application/x-wise-task-condition";function p(i){return i==="GRAPH_CHARACTERISTIC"?"Число":i==="GRAPH_NEW_GRAPH"?"Новый граф":"Свойство"}function g(i){return i==="GRAPH_CHARACTERISTIC"?"Считает число и сравнивает его со значением":i==="GRAPH_NEW_GRAPH"?"Строит новый граф и проверяет его":"Проверяет, выполняется ли свойство"}function c(i){return i<=0?"":i===1?"Уже в задаче":"В задаче: "+i}function f(i){const e=[];for(const n of i)e.includes(n.category)||e.push(n.category);return e}function l(i,e){const n={},r=[];for(const t of i)n[t.id]=!0,r.push(t);for(const t of e)n[t.id]||(n[t.id]=!0,r.push(t));return r}const d=s(`
  query GetTaskConditionPlugins($page: Int!, $pageSize: Int!) {
    getAllPlugins(
      request: { filter: { isValid: true }, pagination: { page: $page, pageSize: $pageSize } }
    ) {
      items {
        id
        name
        description
        category
        pluginType
        graphType
        isValid
      }
      pagination {
        hasNext
      }
    }
  }
`);export{u as C,d as G,o as P,l as a,g as b,f as c,p,c as u};
