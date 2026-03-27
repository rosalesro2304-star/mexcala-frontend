"use client";
import { useEffect, useState, useCallback } from "react";

interface Cooperante {
  id: number;
  nombre_completo: string;
  deuda_restante: number;
}

export default function Home() {
  // --- ESTADOS DE SEGURIDAD (NUEVOS) ---
  const [token, setToken] = useState<string | null>(null);
  const [rol, setRol] = useState<string | null>(null); // <--- NUEVA LÍNEA
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorLogin, setErrorLogin] = useState("");

  // El Estado: Next.js 'observa' esta variable
  const [cooperantes, setCooperantes] = useState<Cooperante[]>([]);

  // --- NUEVA FUNCIÓN: Inicio de sesión ---
  const manejarLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorLogin("");

    const formData = new URLSearchParams();
    formData.append("username", username);
    formData.append("password", password);

    try {
      const respuesta = await fetch("https://mexcala-backend-1.onrender.com/login", {
        method: "POST",
        body: formData,
      });

      if (respuesta.ok) {
        const datos = await respuesta.json();
        setToken(datos.access_token); // Guardamos el token para entrar
        setRol(datos.rol)             // Guardamos si es un cobrador o es admin
      } else {
        setErrorLogin("Usuario o contraseña incorrectos");
      }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (error) {
      setErrorLogin("Error al conectar con el servidor backend");
    }
  };

  // --- NUEVA FUNCIÓN: Cerrar sesión ---
  const cerrarSesion = () => {
    setToken(null);
    setRol(null); //Borramos wl rol al salir
    setUsername("");
    setPassword("");
    setCooperantes([]);
  };

  // Busca los datos en la base de datos
  const cargarDatos = useCallback(async () => {
    if (!token) return; // Solo busca datos si ya pasamos la seguridad
    try {
      const respuesta = await fetch("https://mexcala-backend-1.onrender.com/cooperantes/");
      const datos = await respuesta.json();
      setCooperantes(datos); // Actualiza el estado
    } catch (error) {
      console.error("Error al conectar con el backend:", error);
    }
  }, [token]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    cargarDatos();
  }, [cargarDatos]);

  // NUEVA FUNCIÓN: Envía el abono y dispara la Factory en el backend
  const manejarAbono = async (id: number, nombre: string) => {
    // 1. Pedimos la cantidad con un cuadro de diálogo nativo
    const cantidadStr = window.prompt(`¿Cuánto va a abonar ${nombre}?`);
    
    // Si cancela o no pone nada, no hacemos nada
    if (!cantidadStr) return; 

    const cantidad = parseFloat(cantidadStr);
    if (isNaN(cantidad) || cantidad <= 0) {
      alert("Por favor, ingresa una cantidad válida mayor a 0.");
      return;
    }

    try {
      // 2. Enviamos el pago a tu API de FastAPI
      const url = `https://mexcala-backend-1.onrender.com/aportaciones/?id_cooperante=${id}&monto=${cantidad}`;
      const respuesta = await fetch(url, { method: "POST" });
      const resultado = await respuesta.json();

      if (respuesta.ok) {
        // Mostramos el recibo generado por tu Factory
        alert(`✅ Éxito: ${resultado.mensaje}\nTipo de recibo: ${resultado.tipo_recibo}\nNueva deuda: $${resultado.nueva_deuda}`);
        
        // 3. PATRÓN OBSERVER: Volvemos a cargar los datos. 
        // La tabla detectará el cambio y se actualizará sola.
        cargarDatos();
      } else {
        alert("Error: " + resultado.detail);
      }
    } catch (error) {
      console.error("Error al registrar el abono:", error);
      alert("Hubo un error al conectar con el servidor.");
    }
  };

  // NUEVA FUNCIÓN: Registra un nuevo ciudadano en Mexcala
  const manejarNuevoCooperante = async () => {
    const nombre = window.prompt("Ingresa el nombre completo del nuevo cooperante:");
    
    if (!nombre || nombre.trim() === "") return;

    try {
      const respuesta = await fetch("https://mexcala-backend-1.onrender.com/cooperantes/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ nombre_completo: nombre }),
      });

      if (respuesta.ok) {
        alert(`✅ ${nombre} registrado con éxito. Su deuda inicial es de $2000.00`);
        // PATRÓN OBSERVER: Volvemos a cargar los datos para que aparezca en la tabla
        cargarDatos();
      } else {
        alert("Hubo un error al registrar al cooperante.");
      }
    } catch (error) {
      console.error("Error al registrar:", error);
      alert("No se pudo conectar con el servidor.");
    }
  };

  // NUEVA FUNCIÓN: Solo para que el Administrador registre a los 20 cobradores
  const manejarNuevoCobrador = async () => {
    // 1. Pedimos el nombre de usuario
    const nuevoUsername = window.prompt("👤 Ingresa el nombre de usuario para el nuevo cobrador (ej. juan_perez):");
    if (!nuevoUsername || nuevoUsername.trim() === "") return;

    // 2. Pedimos la contraseña inicial
    const nuevaPassword = window.prompt(`🔑 Ingresa una contraseña temporal para el cobrador '${nuevoUsername}':`);
    if (!nuevaPassword || nuevaPassword.trim() === "") return;

    try {
      // 3. Enviamos los datos a tu nueva ruta del backend
      const respuesta = await fetch("https://mexcala-backend-1.onrender.com/registro", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username: nuevoUsername, password: nuevaPassword }),
      });

      if (respuesta.ok) {
        alert(`✅ ¡Éxito! El cobrador '${nuevoUsername}' ha sido registrado y ya puede iniciar sesión.`);
      } else {
        const errorData = await respuesta.json();
        alert("Error al registrar: " + errorData.detail);
      }
    } catch (error) {
      console.error("Error al registrar cobrador:", error);
      alert("No se pudo conectar con el servidor.");
    }
  };

  // --- RENDERIZADO CONDICIONAL: PANTALLA DE LOGIN ---
  if (!token) {
    return (
      <main className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
        <div className="bg-gray-800 p-8 rounded-lg shadow-2xl border border-gray-700 w-full max-w-md">
          <h1 className="text-3xl font-bold text-white text-center mb-2">Mexcala</h1>
          <p className="text-gray-400 text-center mb-6">Sistema de Cooperaciones</p>
          
          <form onSubmit={manejarLogin} className="space-y-4">
            <div>
              <label className="block text-gray-300 mb-1 text-sm">Administrador</label>
              <input 
                type="text" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full p-2 rounded bg-gray-700 text-white border border-gray-600 focus:border-blue-500 focus:outline-none"
                placeholder="admin"
              />
            </div>
            <div>
              <label className="block text-gray-300 mb-1 text-sm">Contraseña</label>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-2 rounded bg-gray-700 text-white border border-gray-600 focus:border-blue-500 focus:outline-none"
                placeholder="••••••••"
              />
            </div>
            
            {errorLogin && (
              <p className="text-red-400 text-sm text-center bg-red-900/30 p-2 rounded">
                {errorLogin}
              </p>
            )}

            <button 
              type="submit" 
              className="w-full bg-blue-600 text-white font-bold py-2 px-4 rounded hover:bg-blue-500 transition-colors mt-4"
            >
              Ingresar al Panel
            </button>
          </form>
        </div>
      </main>
    );
  }

  // --- RENDERIZADO DEL PANEL (Tu código original) ---
  return (
    <main className="min-h-screen bg-gray-900 text-gray-100 p-8">
      <div className="max-w-4xl mx-auto bg-gray-800 p-6 rounded-lg shadow-xl border border-gray-700">
        
        <div className="flex justify-between items-center mb-6 border-b border-gray-600 pb-2">
          <h1 className="text-2xl font-bold text-white">
            Panel de Control - Mexcala
          </h1>
          <div className="space-x-3">

            {/* Condicion: estos botones solo se dibujan si el rol es admin*/}
            {rol === "admin" && (
              <>
              <button 
              onClick={manejarNuevoCooperante}
              className="bg-blue-600 text-white px-4 py-2 rounded shadow hover:bg-blue-500 transition-transform active:scale-95"
            >
              + Nuevo Cooperante
            </button>

            {/* NUEVO BOTÓN: Crear Cobrador */}
            <button 
              onClick={manejarNuevoCobrador}
              className="bg-purple-600 text-white px-4 py-2 rounded shadow hover:bg-purple-500 transition-transform active:scale-95"
            >
              + Nuevo Cobrador
            </button>
          </>
            )}


            {/* Botón añadido para cerrar sesión */}
            <button 
              onClick={cerrarSesion}
              className="bg-red-600 text-white px-4 py-2 rounded shadow hover:bg-red-500 transition-transform active:scale-95"
            >
              Cerrar Sesión
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-blue-600 text-white">
                <th className="p-3 border border-gray-600">ID</th>
                <th className="p-3 border border-gray-600">Nombre del Cooperante</th>
                <th className="p-3 border border-gray-600">Deuda Restante</th>
                <th className="p-3 border border-gray-600 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cooperantes.map((persona) => (
                <tr key={persona.id} className="hover:bg-gray-700 border-b border-gray-600 transition-colors">
                  <td className="p-3 border border-gray-600 text-center font-bold text-gray-300">
                    {persona.id}
                  </td>
                  <td className="p-3 border border-gray-600 text-gray-200">
                    {persona.nombre_completo}
                  </td>
                  <td className="p-3 border border-gray-600 font-semibold text-red-400">
                    ${persona.deuda_restante.toFixed(2)}
                  </td>
                  <td className="p-3 border border-gray-600 text-center">
                    {/* Conectamos el botón con la nueva función */}
                    <button 
                      onClick={() => manejarAbono(persona.id, persona.nombre_completo)}
                      className="bg-green-600 text-white px-4 py-1 rounded shadow hover:bg-green-500 transition-transform active:scale-95"
                    >
                      Abonar
                    </button>
                  </td>
                </tr>
              ))}
              
              {cooperantes.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-gray-500 italic">
                    No hay cooperantes registrados aún.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}