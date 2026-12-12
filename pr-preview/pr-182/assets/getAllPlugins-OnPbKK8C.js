import{A as t}from"./index-DXyGnNI9.js";const r="application/x-wise-task-plugin",s="application/x-wise-task-condition";function o(i){return i==="GRAPH_CHARACTERISTIC"?"Число":i==="GRAPH_NEW_GRAPH"?"Новый граф":"Свойство"}function p(i){return i==="GRAPH_CHARACTERISTIC"?"Считает число и сравнивает его со значением":i==="GRAPH_NEW_GRAPH"?"Строит новый граф и проверяет его":"Проверяет, выполняется ли свойство"}function u(i){return i<=0?"":i===1?"Уже в задаче":"В задаче: "+i}function g(i){const n=[];for(const e of i)n.includes(e.category)||n.push(e.category);return n}const l=t(`
  query GetTaskConditionPlugins($page: Int!, $pageSize: Int!) {
    getAllPlugins(request: { pagination: { page: $page, pageSize: $pageSize } }) {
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
`);export{s as C,l as G,r as P,p as a,g as b,o as p,u};
