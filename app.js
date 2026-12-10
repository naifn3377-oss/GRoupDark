(() => {
  const $ = (id) => document.getElementById(id);
  const loginView = $("loginView"), toolsView = $("toolsView");
  let supabaseClient = null;

  function showMessage(text, target = "loginMessage") {
    $(target).textContent = text || "";
  }

  function showSignedIn(user) {
    loginView.classList.add("hidden");
    toolsView.classList.remove("hidden");
    $("signOut").classList.remove("hidden");
    showMessage("");
    loadTools();
  }

  async function loadTools() {
    const grid = $("toolsGrid");
    grid.innerHTML = "";
    if (!supabaseClient) return;
    const { data, error } = await supabaseClient
      .from("tools")
      .select("id,name,description,image_url,download_url")
      .order("created_at", { ascending: false });

    if (error) {
      showMessage("تعذر تحميل الأدوات. تأكد من إعداد جدول tools وسياسات القراءة.", "toolsMessage");
      return;
    }
    $("toolCount").textContent = `${data.length} أدوات`;
    if (!data.length) {
      showMessage("لا توجد أدوات حالياً. أضف أول أداة من لوحة Supabase.", "toolsMessage");
      return;
    }
    showMessage("", "toolsMessage");
    for (const tool of data) {
      const card = document.createElement("article");
      card.className = "tool-card";
      const img = document.createElement("img");
      img.className = "tool-image";
      img.alt = tool.name;
      img.src = tool.image_url || "";
      img.loading = "lazy";
      const body = document.createElement("div");
      body.className = "tool-body";
      const title = document.createElement("h3");
      title.textContent = tool.name;
      const desc = document.createElement("p");
      desc.textContent = tool.description || "";
      const link = document.createElement("a");
      link.className = "download";
      link.textContent = "تحميل الأداة";
      link.href = tool.download_url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      body.append(title, desc, link);
      card.append(img, body);
      grid.append(card);
    }
  }

  async function signIn(provider) {
    if (!supabaseClient) {
      showMessage("أضف رابط ومفتاح Supabase داخل config.js أولاً.");
      return;
    }
    const { error } = await supabaseClient.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin }
    });
    if (error) showMessage("تعذر بدء تسجيل الدخول: " + error.message);
  }

  async function init() {
    if (window.SUPABASE_URL?.startsWith("https://") &&
        window.SUPABASE_ANON_KEY &&
        !window.SUPABASE_ANON_KEY.startsWith("PASTE_")) {
      const { createClient } = window.supabase;
      supabaseClient = createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
      const { data: { session } } = await supabaseClient.auth.getSession();
      if (session?.user) showSignedIn(session.user);
      supabaseClient.auth.onAuthStateChange((_event, session) => {
        if (session?.user) showSignedIn(session.user);
        else {
          toolsView.classList.add("hidden");
          loginView.classList.remove("hidden");
          $("signOut").classList.add("hidden");
        }
      });
    }
  }

  $("googleLogin").addEventListener("click", () => signIn("google"));
  $("discordLogin").addEventListener("click", () => signIn("discord"));
  $("signOut").addEventListener("click", async () => {
    if (supabaseClient) await supabaseClient.auth.signOut();
  });
  init();
})();
