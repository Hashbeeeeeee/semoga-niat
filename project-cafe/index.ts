interface MenuItem {
  id: string;
  nama: string;
  harga: number;
  kategori: string;
}

interface OrderItem {
  nama: string;
  qty: number;
  catatan?: string;
}

interface Order {
  id: string;
  pelanggan: string;
  items: OrderItem[];
  status: "menunggu" | "diproses" | "selesai";
  waktu: string;
}

const menuKafe: MenuItem[] = [
  { id: "M1", nama: "Es Kopi Susu Gula Aren", harga: 22000, kategori: "Kopi" },
  { id: "M2", nama: "Americano", harga: 18000, kategori: "Kopi" },
  { id: "M3", nama: "Matcha Latte", harga: 25000, kategori: "Non-Kopi" },
  { id: "M4", nama: "Croissant Butter", harga: 20000, kategori: "Pastry" },
];

const antrianPesanan: Order[] = [];

Bun.serve({
  port: 3000,
  async fetch(req, server) {
    const url = new URL(req.url);

    if (url.pathname === "/ws") {
      if (server.upgrade(req)) return;
      return new Response("Gagal terhubung ke WebSocket", { status: 400 });
    }

    if (url.pathname === "/") {
      return new Response(Bun.file("public/index.html"));
    }
    if (url.pathname === "/dapur") {
      return new Response(Bun.file("public/dapur.html"));
    }

    if (url.pathname === "/api/menu" && req.method === "GET") {
      return Response.json(menuKafe);
    }

    if (url.pathname === "/api/orders" && req.method === "GET") {
      return Response.json(antrianPesanan);
    }

    if (url.pathname === "/api/orders" && req.method === "POST") {
      const body = (await req.json()) as{
        pelanggan?:string;
        items?: OrderItem[];
      };
      const pesananBaru: Order = {
        id: `ORD-${Date.now().toString().slice(-4)}`,
        pelanggan: body.pelanggan || "Pelanggan",
        items: body.items || [],
        status: "menunggu",
        waktu: new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      antrianPesanan.push(pesananBaru);

      server.publish(
        "dapur",
        JSON.stringify({ type: "PESANAN_BARU", data: pesananBaru }),
      );

      return Response.json(pesananBaru, { status: 201 });
    }

    if (url.pathname === "/api/orders/status" && req.method === "POST") {
      const { id, status } = (await req.json()) as {
        id : string;
        status: Order["status"];
      };
      const pesanan = antrianPesanan.find((item) => item.id === id);

      if (!pesanan) {
        return Response.json(
          { error: "Pesanan tidak ditemukan" },
          { status: 404 },
        );
      }

      pesanan.status = status;

      server.publish(
        "dapur",
        JSON.stringify({ type: "UPDATE_STATUS", data: antrianPesanan }),
      );

      return Response.json(pesanan);
    }

    return new Response("Halaman tidak ditemukan", { status: 404 });
  },
  websocket: {
    open(ws) {
      ws.subscribe("dapur");
      console.log("Layar dapur terhubung ke WebSocket");
    },
    message() {},
  },
});

console.log("Server kafe berjalan di http://localhost:3000");
