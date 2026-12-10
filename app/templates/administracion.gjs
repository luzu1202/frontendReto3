import ProductCrud from '../components/product-crud';
import AclQaPlan from '../components/acl-qa-plan';
import CommercialWorkspace from '../components/commercial-workspace';
import LocalWorkspace from '../components/local-workspace';
import ErpWorkspace from '../components/erp-workspace';

<template>
  <LocalWorkspace @area="administracion" @title="Administración"><ErpWorkspace
    /></LocalWorkspace>
  <ProductCrud />
  <CommercialWorkspace @area="administracion" />
  <AclQaPlan />
</template>
