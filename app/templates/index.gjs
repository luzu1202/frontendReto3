import CatalogMenu from '../components/catalog-menu';
import StoreInformation from '../components/store-information';

<template>
  <section class="hero">
    <div class="hero-copy">
      <h1>El antojo tiene <em>nombre propio.</em></h1>
      <p>Hamburguesas, alitas y malteadas. Bienvenido a Brasa Urbana.</p>
      <div class="shop-links"><a href="#catalogo" class="button">Ver menú</a><a
          href="#promociones"
        >Ver promociones</a></div>
    </div>
    <div class="hero-photo">
      <img
        src="/images/la-urbana.jpg"
        width="900"
        height="900"
        alt="Hamburguesa La Urbana"
      />
    </div>
  </section>
  <CatalogMenu />
  <StoreInformation />
</template>
