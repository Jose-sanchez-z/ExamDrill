import { examples, parseDrill } from '../utils/drillParser.js'

const markdown = {
  quiz:
    examples.quiz +
    `

### ¿Qué valor produce \`len([2, 4, 6])\` en Python?
- [ ] 6
- [ ] 12
- [x] 3
- [ ] 0
> Explicación: len cuenta los elementos, no sus valores.

### ¿Cuál es la complejidad de una búsqueda binaria?
- [ ] $O(n)$
- [x] $O(\\log n)$
- [ ] $O(n^2)$
- [ ] $O(1)$
> Explicación: Cada comparación descarta la mitad de los elementos restantes de una colección ordenada.

### ¿Qué palabra clave selecciona filas en SQL?
- [x] SELECT
- [ ] DROP
- [ ] ALTER
- [ ] INSERT
> Explicación: SELECT consulta datos de una o más tablas.

### ¿Qué imprime este fragmento de Python?
\`\`\`python
print(7 // 2)
\`\`\`
- [ ] 3.5
- [x] 3
- [ ] 4
- [ ] 1
> Explicación: La división entera redondea hacia abajo.

### ¿Qué estructura sigue el principio LIFO?
- [ ] Una cola
- [ ] Un grafo
- [ ] Una tabla
- [x] Una pila
> Explicación: En una pila, el último elemento en entrar es el primero en salir.`,
  flashcards:
    examples.flashcards.replace('Conceptos de biología', 'Biología celular') +
    `

### ¿Qué orgánulo produce la mayor parte del ATP en una célula aerobia?
> Reverso: La mitocondria.
- Tip: Piensa en la respiración celular.

### ¿Qué molécula porta la información genética?
> Reverso: El ADN.

### ¿Qué sintetizan los ribosomas?
> Reverso: Proteínas a partir de las instrucciones del ARN mensajero.

### ¿Cuál es la función de la membrana plasmática?
> Reverso: Regular el intercambio de sustancias entre la célula y su entorno.
- Tip: Es una barrera selectiva.`,
  true_false:
    examples.true_false.replace('Lógica y razonamiento', 'Lógica proposicional') +
    `

### Una conjunción es verdadera únicamente cuando ambos operandos son verdaderos.
- [x] Verdadero
- [ ] Falso
> Explicación: La conjunción exige que se cumplan las dos condiciones.

### Una tautología siempre es falsa.
- [ ] Verdadero
- [x] Falso
> Explicación: Una tautología es verdadera bajo cualquier asignación de valores.

### Negar dos veces una proposición clásica conserva su valor de verdad.
- [x] Verdadero
- [ ] Falso
> Explicación: La doble negación recupera la proposición original.

### La disyunción inclusiva permite que ambas proposiciones sean verdaderas.
- [x] Verdadero
- [ ] Falso
> Explicación: Es suficiente que al menos una sea verdadera.`,
  oral_defense:
    examples.oral_defense +
    `

### ¿Cómo describirías un sistema basado en eventos?
- Claves: productores, eventos, consumidores
> Respuesta modelo: Los productores publican eventos y los consumidores reaccionan a ellos.

### ¿Qué permite escalar horizontalmente un servicio?
- Claves: instancias, carga, distribución
> Respuesta modelo: Añadir instancias y aplicar una distribución de la carga entre ellas.

### ¿Qué ventajas ofrece una interfaz entre componentes?
- Claves: contrato, implementación, acoplamiento
> Respuesta modelo: Una interfaz define un contrato, oculta la implementación y reduce el acoplamiento.`,
}
export function initialDecks() {
  return Object.entries(markdown).map(([mode, md]) => {
    const { title, items } = parseDrill(md, mode)
    return { id: mode, title, mode, items }
  })
}
