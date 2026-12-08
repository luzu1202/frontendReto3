import CommercialWorkspace from '../components/commercial-workspace';
import LocalWorkspace from '../components/local-workspace';
import CustomerAccount from '../components/customer-account';
<template>
  <LocalWorkspace @area="cuenta" @title="Mi cuenta"><CustomerAccount
    /></LocalWorkspace>
  <CommercialWorkspace @area="cuenta" />
</template>
