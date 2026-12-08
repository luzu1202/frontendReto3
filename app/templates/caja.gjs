import CommercialWorkspace from '../components/commercial-workspace';
import LocalWorkspace from '../components/local-workspace';
import CashierPreview from '../components/cashier-preview';
<template>
  <LocalWorkspace @area="caja" @title="Caja"><CashierPreview /></LocalWorkspace>
  <CommercialWorkspace @area="caja" />
</template>
