
(() => {
  const $ = (id) => document.getElementById(id);

  const loginView = $("loginView");
  const toolsView = $("toolsView");
  const adminPanel = $("adminPanel");

  let supabaseClient = null;
  let isAdmin = false;
  let editingToolId = null;
  let checkingMembership = false;

  function message(text, target = "loginMessage") {
    const element = $(target);
    if (element) element.textContent = text || "";
  }

  function resetToolForm() {
    editingToolId = null;
    $("toolForm").reset();
    $("toolForm").querySelector('button[type="submit"]').textContent =
      "إضافة الأداة";
    $("cancelEdit").classList.add("hidden");
  }

  function clearTools() {
    $("toolsGrid").innerHTML = "";
    $("toolCount").textContent = "";
  }

  function showLogin() {
    isAdmin = false;
    clearTools();
    toolsView.classList.add("hidden");
    loginView.classList.remove("hidden");
    $("signOut").classList.add("hidden");
    $("adminToggle").classList.add("hidden");
    adminPanel.classList.add("hidden");
    $("linkDiscordButton")?.classList.add("hidden");
  }

  async function checkDiscordMembership() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error || !data.session?.access_token) {
      throw new Error("انتهت جلسة تسجيل الدخول.");
    }

    const response = await fetch("/api/check-membership", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${data.session.access_token}`,
        "Content-Type": "application/json"
      }
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "تعذر التحقق من العضوية.");
    }

    return result;
  }

  function createDiscordLinkButton() {
    let button = $("linkDiscordButton");

    if (button) return button;

    button = document.createElement("button");
    button.id = "linkDiscordButton";
    button.type = "button";
    button.textContent = "ربط حساب Discord";

    $("toolsMessage").after(button);

    button.addEventListener("click", async () => {
      button.disabled = true;
      button.textContent = "جاري ربط الحساب...";

      const { error } = await supabaseClient.auth.linkIdentity({
        provider: "discord",
        options: {
          redirectTo: window.location.origin,
          scopes: "identify"
        }
      });

      if (error) {
        message("تعذر ربط Discord: " + error.message, "toolsMessage");
        button.disabled = false;
        button.textContent = "ربط حساب Discord";
      }
    });

    return button;
  }

  async function loadTools() {
    const grid = $("toolsGrid");
    grid.innerHTML = "";

    const { data, error } = await supabaseClient
      .from("tools")
      .select("id,name,description,image_url,download_url")
      .order("created_at", { ascending: false });

    if (error) {
      message("تعذر تحميل الأدوات: " + error.message, "toolsMessage");
      return;
    }

    $("toolCount").textContent = `${data.length} أدوات`;

    if (!data.length) {
      message("لا توجد أدوات حالياً.", "toolsMessage");
      return;
    }

    message("", "toolsMessage");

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

      if (isAdmin) {
        const actions = document.createElement("div");
        actions.className = "admin-actions";

        const edit = document.createElement("button");
        edit.className = "small-btn";
        edit.textContent = "تعديل";

        edit.addEventListener("click", () => {
          editingToolId = tool.id;
          $("toolName").value = tool.name || "";
          $("toolDescription").value = tool.description || "";
          $("toolImage").value = tool.image_url || "";
          $("toolDownload").value = tool.download_url || "";

          $("toolForm").querySelector('button[type="submit"]').textContent =
            "حفظ التعديلات";

          $("cancelEdit").classList.remove("hidden");
          adminPanel.scrollIntoView({ behavior: "smooth" });
        });

        const remove = document.createElement("button");
        remove.className = "danger-btn";
        remove.textContent = "حذف";

        remove.addEventListener("click", async () => {
          if (!confirm(`هل تريد حذف الأداة "${tool.name}"؟`)) return;

          const { error } = await supabaseClient
            .from("tools")
            .delete()
            .eq("id", tool.id);

          if (error) {
            message("تعذر الحذف: " + error.message, "adminMessage");
            return;
          }

          message("تم حذف الأداة.", "adminMessage");
          await loadTools();
        });

        actions.append(edit, remove);
        body.append(actions);
      }

      card.append(img, body);
      grid.append(card);
    }
  }

  async function loadAdmins() {
    const list = $("adminsList");
    list.innerHTML = "";

    const { data, error } = await supabaseClient
      .from("admins")
      .select("user_id")
      .order("added_at", { ascending: true });

    if (error) {
      message(
        "تعذر تحميل قائمة المدراء: " + error.message,
        "adminUsersMessage"
      );
      return;
    }

    for (const admin of data) {
      const item = document.createElement("div");
      item.className = "admin-item";

      const id = document.createElement("span");
      id.textContent = admin.user_id;

      const remove = document.createElement("button");
      remove.className = "danger-btn";
      remove.textContent = "إزالة";

      remove.addEventListener("click", async () => {
        if (data.length <= 1) {
          message("لا يمكن إزالة آخر مدير.", "adminUsersMessage");
          return;
        }

        if (!confirm("هل تريد إزالة صلاحية هذا المدير؟")) return;

        const { error } = await supabaseClient
          .from("admins")
          .delete()
          .eq("user_id", admin.user_id);

        if (error) {
          message(
            "تعذر إزالة المدير: " + error.message,
            "adminUsersMessage"
          );
          return;
        }

        message("تمت إزالة صلاحية المدير.", "adminUsersMessage");
        await loadAdmins();
      });

      item.append(id, remove);
      list.append(item);
    }
  }

  async function showSignedIn(user) {
    if (checkingMembership) return;

    checkingMembership = true;

    loginView.classList.add("hidden");
    toolsView.classList.remove("hidden");
    $("signOut").classList.remove("hidden");

    isAdmin = false;
    clearTools();

    $("adminToggle").classList.add("hidden");
    adminPanel.classList.add("hidden");

    message(
      "جاري التحقق من عضويتك في سيرفر Discord...",
      "toolsMessage"
    );

    try {
      const result = await checkDiscordMembership();

      if (!result.isMember) {
        isAdmin = false;
        clearTools();
        $("adminToggle").classList.add("hidden");

        if (result.reason === "discord_not_linked") {
          message(
            "اربط حساب Discord أولاً حتى نتحقق من عضويتك.",
            "toolsMessage"
          );

          const button = createDiscordLinkButton();
          button.disabled = false;
          button.textContent = "ربط حساب Discord";
          button.classList.remove("hidden");
        } else {
          message(
            "يجب أن تكون عضواً في سيرفرنا حتى تتمكن من مشاهدة الأدوات.",
            "toolsMessage"
          );

          $("linkDiscordButton")?.classList.add("hidden");
        }

        return;
      }

      $("linkDiscordButton")?.classList.add("hidden");

      const { data, error } = await supabaseClient.rpc("is_admin");

      isAdmin = !error && data === true;

      $("adminToggle").classList.toggle("hidden", !isAdmin);

      if (isAdmin) {
        await loadAdmins();
      }

      await loadTools();

    } catch (error) {
      isAdmin = false;
      clearTools();
      $("adminToggle").classList.add("hidden");

      message(
        "تعذر التحقق من عضويتك. حاول تسجيل الخروج والدخول مجدداً.",
        "toolsMessage"
      );

      console.error(error);

    } finally {
      checkingMembership = false;
    }
  }

  async function signIn(provider) {
    if (!supabaseClient) {
      message("تعذر الاتصال بقاعدة البيانات.");
      return;
    }

    const { error } = await supabaseClient.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: window.location.origin,
        scopes: provider === "discord" ? "identify" : undefined
      }
    });

    if (error) {
      message("تعذر تسجيل الدخول: " + error.message);
    }
  }

  async function init() {
    if (
      !window.SUPABASE_URL?.startsWith("https://") ||
      !window.SUPABASE_ANON_KEY
    ) {
      message("تأكد من إعداد config.js.");
      return;
    }

    const { createClient } = window.supabase;

    supabaseClient = createClient(
      window.SUPABASE_URL,
      window.SUPABASE_ANON_KEY
    );

    const { data, error } = await supabaseClient.auth.getSession();

    if (error) {
      message("تعذر قراءة جلسة الدخول: " + error.message);
      return;
    }

    if (data.session?.user) {
      await showSignedIn(data.session.user);
    }

    supabaseClient.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        Promise.resolve().then(() => showSignedIn(session.user));
      } else {
        checkingMembership = false;
        showLogin();
      }
    });
  }

  $("googleLogin").addEventListener("click", () => signIn("google"));
  $("discordLogin").addEventListener("click", () => signIn("discord"));

  $("signOut").addEventListener("click", async () => {
    if (supabaseClient) {
      await supabaseClient.auth.signOut();
    }
  });

  $("adminToggle").addEventListener("click", () => {
    adminPanel.classList.toggle("hidden");

    if (!adminPanel.classList.contains("hidden")) {
      loadAdmins();
    }
  });

  $("cancelEdit").addEventListener("click", resetToolForm);

  $("toolForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!isAdmin) return;

    const tool = {
      name: $("toolName").value.trim(),
      description: $("toolDescription").value.trim(),
      image_url: $("toolImage").value.trim() || null,
      download_url: $("toolDownload").value.trim()
    };

    const query = editingToolId
      ? supabaseClient.from("tools").update(tool).eq("id", editingToolId)
      : supabaseClient.from("tools").insert(tool);

    const { error } = await query;

    if (error) {
      message("تعذر حفظ الأداة: " + error.message, "adminMessage");
      return;
    }

    message(
      editingToolId
        ? "تم تعديل الأداة بنجاح."
        : "تمت إضافة الأداة بنجاح.",
      "adminMessage"
    );

    resetToolForm();
    await loadTools();
  });

  $("adminForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!isAdmin) return;

    const userId = $("newAdminId").value.trim();

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuidPattern.test(userId)) {
      message("تأكد من صحة User ID.", "adminUsersMessage");
      return;
    }

    const { error } = await supabaseClient
      .from("admins")
      .insert({ user_id: userId });

    if (error) {
      message(
        error.code === "23505"
          ? "هذا الحساب مدير بالفعل."
          : "تعذرت إضافة المدير: " + error.message,
        "adminUsersMessage"
      );
      return;
    }

    $("adminForm").reset();
    message("تمت إضافة المدير بنجاح.", "adminUsersMessage");
    await loadAdmins();
  });

  init();
})();
