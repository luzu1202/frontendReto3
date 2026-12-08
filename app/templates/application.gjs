import { pageTitle } from 'ember-page-title';
import BrasaShell from '../components/brasa-shell';

<template>
  {{pageTitle "Brasa Urbana"}}
  <BrasaShell>{{outlet}}</BrasaShell>
</template>
