import AclQaPlan from '../components/acl-qa-plan';
import CommercialWorkspace from '../components/commercial-workspace';
import LocalWorkspace from '../components/local-workspace';
import ErpWorkspace from '../components/erp-workspace';

<template>
  <LocalWorkspace @area="administracion" @title="Administración"><ErpWorkspace
    /></LocalWorkspace>
  <CommercialWorkspace @area="administracion" />
  <AclQaPlan />
</template>
