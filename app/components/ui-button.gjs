<template>
  <button
    class="button"
    type={{@type}}
    disabled={{@disabled}}
    ...attributes
  >{{yield}}</button>
</template>
