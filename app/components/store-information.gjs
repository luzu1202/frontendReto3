import Component from '@glimmer/component';
import { action } from '@ember/object';
import { on } from '@ember/modifier';

export default class StoreInformation extends Component {
  @action sendSuggestion(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const body = [
      fields.get('nombre'),
      fields.get('email'),
      fields.get('comentario').trim(),
    ]
      .filter(Boolean)
      .join('\n\n');
    window.location.href =
      'mailto:hola@brasaurbana.ec?subject=Sugerencia%20para%20Brasa%20Urbana&body=' +
      encodeURIComponent(body);
  }

  <template>
    <section id="historia" class="shop-section" aria-labelledby="story-heading">
      <h2 id="story-heading">Nuestra historia</h2>
      <p>Preparamos comida rápida con ingredientes frescos y recetas con
        personalidad, en Quito.</p>
      <a href="#contacto">Conoce nuestro local</a>
    </section>
    <section
      id="contacto"
      class="shop-section store-contact"
      aria-labelledby="contact-heading"
    >
      <div>
        <h2 id="contact-heading">Nos vemos en la mesa</h2>
        <address>Av. 6 de Diciembre y Whymper, Quito, Ecuador</address>
        <p>Lunes a domingo, de 12:00 a 22:30</p>
        <p><a href="tel:+593998765432">+593 99 876 5432</a></p>
        <p><a href="mailto:hola@brasaurbana.ec">hola@brasaurbana.ec</a></p>
      </div>
      <form class="panel suggestion-form" {{on "submit" this.sendSuggestion}}>
        <h3>Sugerencias y comentarios</h3>
        <label class="field">Nombre (opcional)
          <input name="nombre" autocomplete="name" maxlength="80" />
        </label>
        <label class="field">Correo (opcional)
          <input
            name="email"
            type="email"
            autocomplete="email"
            maxlength="120"
          />
        </label>
        <label class="field">Tu sugerencia o comentario
          <textarea
            name="comentario"
            rows="4"
            required
            minlength="5"
            maxlength="1000"
          ></textarea>
        </label>
        <p>Se abrirá tu aplicación de correo.</p>
        <button class="button" type="submit">Enviar por correo</button>
      </form>
    </section>
  </template>
}
