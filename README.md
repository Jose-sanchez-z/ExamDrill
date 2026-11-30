# ExamDrill

Entrenador de repaso activo y sustentación oral para web y Android. Importa mazos Markdown, practica en cuatro modos y combina temas en un simulacro cronometrado. La primera apertura carga cuatro mazos de ejemplo.

## Ejecutar en local

Usa Node.js 20.19 o posterior y npm. Desde la raíz del repositorio, ejecuta estos comandos.

```bash
npm ci
npm run dev
```

Abre la dirección que indica Vite. Para ejecutar las pruebas y servir la versión de producción con soporte sin conexión, usa estos comandos.

```bash
npm test
npm run build
npm run preview
```

La versión web de producción almacena la aplicación en caché tras la primera carga en HTTPS o localhost. Los mazos, intentos y preferencias se guardan en IndexedDB mediante localForage. En **Ajustes**, usa **Exportar JSON** para trasladarlos a otro dispositivo. La importación valida el archivo y pide confirmación antes de reemplazar la biblioteca.

## Estudiar

- **Quiz y Verdadero / Falso.** Selecciona una respuesta para ver la corrección y su explicación. En V/F también puedes consultar tu racha.
- **Flashcards.** Toca la tarjeta para ver el reverso. Pulsa **Dominada** o desliza a la derecha para marcar un acierto. **Repetir luego** y el deslizamiento a la izquierda la guardan para un repaso de falladas.
- **Sustentación oral.** Dicta en español de Colombia o escribe tu respuesta. Al terminar el dictado se calcula la cobertura de claves. Puedes editar el texto y volver a evaluarlo. Se cuentan palabras y frases completas, ignorando mayúsculas y tildes. La cobertura compara términos, sin evaluar equivalencias semánticas.
- **Simulacro.** Selecciona dos o más mazos y elige la cantidad y el tiempo límite. Las preguntas se distribuyen entre los mazos seleccionados y se mezclan. Si pides más preguntas de las disponibles, se incluyen todas una sola vez. Las flashcards se adaptan a respuesta escrita y se comparan con su reverso normalizado. Las soluciones se revelan al finalizar. Al vencer el plazo, las preguntas sin responder reciben cero.
- **Resultados.** La nota es cinco veces el promedio de los puntajes de las preguntas. Una sustentación puede recibir crédito parcial. El porcentaje de aciertos cuenta las respuestas completamente correctas. Se aprueba desde 3.00. Puedes revisar el desglose por mazo y repasar las falladas. Un acierto posterior retira esa pregunta del repaso global.

El dictado web requiere un navegador compatible con Web Speech y permiso de micrófono. Android utiliza el reconocedor del dispositivo. El reconocimiento puede necesitar conexión según el proveedor o los idiomas instalados. La entrada por teclado está disponible en ambos casos.

## Crear un mazo con Markdown

En **Inicio → Agregar mazo**, elige un modo. **Copiar Prompt para IA** copia las instrucciones y el ejemplo de ese modo. Pega el Markdown generado o sube un archivo `.md`. Revisa el conteo antes de guardar. Usa un título `#`, un encabezado `###` por ítem y los campos correspondientes. En Quiz y V/F marca exactamente una opción con `[x]`.

### Quiz

```markdown
# Álgebra
### ¿Cuánto vale $x^2$ si $x=3$?
- [ ] 3
- [x] 9
- [ ] 6
- [ ] 12
> Explicación: $3^2=3\times3=9$.
```

### Flashcards

```markdown
# Biología celular
### ¿Qué es la mitosis?
> Reverso: División celular que produce dos células hijas genéticamente idénticas.
- Tip: Recuerda el número de células resultantes.
```

### Verdadero / Falso

```markdown
# Bases de datos
### Una clave primaria identifica de manera única cada fila.
- [x] Verdadero
- [ ] Falso
> Explicación: La clave primaria impone unicidad y excluye los valores nulos.
```

### Sustentación oral

```markdown
# Diseño de sistemas
### Explica la separación de responsabilidades.
- Claves: módulos, responsabilidad, mantenimiento
> Respuesta modelo: Dividir el sistema en módulos con una responsabilidad definida facilita su mantenimiento.
```

Las preguntas y explicaciones admiten fórmulas entre `$...$` o `$$...$$`, código en línea y bloques delimitados por tres acentos graves con el lenguaje, por ejemplo `java`, `python`, `sql` o `bash`.

## Compilar el APK con GitHub Actions

1. Sube el proyecto a GitHub con el archivo [.github/workflows/build-apk.yml](.github/workflows/build-apk.yml) en la rama principal.
2. En **Actions**, abre **Compilar APK de ExamDrill** y selecciona **Run workflow**. Cada push a `main` también inicia una compilación.
3. Cuando finalice, descarga **ExamDrill-APK** de **Artifacts**, extrae `app-debug.apk` e instálalo en Android. Es un APK de depuración con el identificador `com.examdrill.app`.

El flujo usa Node 20, Temurin 21, el SDK del runner, Android 35 y Build Tools 35.0.0. Compila la web, genera el proyecto Android con Capacitor, añade el permiso de micrófono, sincroniza los plugins y ejecuta Gradle.

### Compilación local de Android

Con Java 21, un Android SDK configurado mediante `ANDROID_HOME`, la plataforma 35, Build Tools 35.0.0 y las licencias aceptadas, ejecuta desde la raíz del proyecto:

```bash
npm ci
npm run build
npx cap add android  # Solo al crear el proyecto nativo por primera vez
npx cap sync android
cd android
chmod +x gradlew
./gradlew assembleDebug
```

El plugin de voz incluye el permiso `RECORD_AUDIO` en su manifiesto, que Android combina con el de la aplicación. El APK se genera en `android/app/build/outputs/apk/debug/app-debug.apk`. Después de cambiar la web, repite la compilación web y la sincronización antes de volver a compilar el APK.
