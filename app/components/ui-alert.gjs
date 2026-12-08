<template>
  <div class="alert" role="alert">
    <p>{{@message}}</p>
    {{#if @details.length}}
      <ul>
        {{#each @details as |detail|}}<li>{{detail.path}}:
            {{detail.msg}}</li>{{/each}}
      </ul>
    {{/if}}
  </div>
</template>
