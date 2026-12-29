package com.raulersito.digital;

import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.io.*;
import java.net.*;
import java.util.*;
import java.util.concurrent.*;
import org.json.JSONObject;

/** TCP en la red local: un mensaje por línea. La lógica del juego está en net.js. */
public class Lan {
    private static final int PORT = 8988;
    private final WebView web;
    private final Map<Integer, Socket> peers = new ConcurrentHashMap<>();
    private final ScheduledExecutorService out = Executors.newSingleThreadScheduledExecutor();
    private ServerSocket server;
    private int next = 1;

    Lan(WebView w) {
        web = w;
        out.scheduleWithFixedDelay(() -> { for (int id : peers.keySet()) write(id, ""); }, 3, 3, TimeUnit.SECONDS);
    }

    /** Compara con la huella que GitHub Actions guarda desde el secreto ADMIN_KEY. */
    @JavascriptInterface public boolean admin(String key) {
        try (BufferedReader in = new BufferedReader(new InputStreamReader(web.getContext().getAssets().open("admin.txt")))) {
            StringBuilder hex = new StringBuilder();
            for (byte b : java.security.MessageDigest.getInstance("SHA-256").digest(key.getBytes("UTF-8")))
                hex.append(String.format("%02x", b & 0xff));
            return !key.isEmpty() && hex.toString().equals(in.readLine());
        } catch (Exception e) { return false; }
    }

    @JavascriptInterface public String ip() {
        String found = "";
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces()))
                for (InetAddress a : Collections.list(n.getInetAddresses()))
                    if (a instanceof Inet4Address && a.isSiteLocalAddress()) {
                        if (n.getName().contains("wlan") || n.getName().contains("ap")) return a.getHostAddress();
                        if (!n.getName().contains("rmnet")) found = a.getHostAddress();
                    }
        } catch (Exception ignored) { }
        return found;
    }

    @JavascriptInterface public synchronized boolean host() {
        close();
        try {
            ServerSocket s = new ServerSocket(PORT);
            server = s;
            new Thread(() -> {
                try { while (true) add(s.accept()); } catch (IOException ignored) { }
            }).start();
            return true;
        } catch (IOException e) { return false; }
    }

    @JavascriptInterface public void join(String ip) {
        close();
        new Thread(() -> {
            try {
                Socket s = new Socket();
                s.connect(new InetSocketAddress(ip, PORT), 5000);
                add(s);
            } catch (IOException e) { emit("close", 0, ""); }
        }).start();
    }

    private void add(Socket s) {
        final int id;
        synchronized (this) { id = next++; }
        peers.put(id, s);
        new Thread(() -> {
            try {
                s.setSoTimeout(10000);
                BufferedReader in = new BufferedReader(new InputStreamReader(s.getInputStream(), "UTF-8"));
                emit("open", id, "");
                String line;
                while ((line = in.readLine()) != null) if (!line.isEmpty()) emit("data", id, line);
            } catch (IOException ignored) { }
            if (peers.remove(id) != null) emit("close", id, "");
            try { s.close(); } catch (IOException ignored) { }
        }).start();
    }

    private void write(int id, String msg) {
        Socket s = peers.get(id);
        if (s == null) return;
        try { s.getOutputStream().write((msg + "\n").getBytes("UTF-8")); }
        catch (IOException e) { try { s.close(); } catch (IOException ignored) { } }
    }

    @JavascriptInterface public void send(int id, String msg) { out.execute(() -> write(id, msg)); }

    @JavascriptInterface public synchronized void close() {
        try { if (server != null) server.close(); } catch (IOException ignored) { }
        server = null;
        for (Socket s : new ArrayList<>(peers.values())) {
            try { s.close(); } catch (IOException ignored) { }
        }
        peers.clear();
    }

    private void emit(String type, int id, String data) {
        web.post(() -> web.evaluateJavascript("onNet('" + type + "'," + id + "," + JSONObject.quote(data) + ")", null));
    }
}
