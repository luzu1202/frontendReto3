<template>
  <label class="field">
    <span>{{@label}}</span>
    <input
      name={{@name}}
      type={{@type}}
      autocomplete={{@autocomplete}}
      required
      ...attributes
    />
  </label>
</template>
