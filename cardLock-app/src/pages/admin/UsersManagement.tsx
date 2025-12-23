import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import type {
  Client,
  CreateClientData,
  UpdateClientData,
} from "../../types/users";
import {
  useCreateUser,
  useGetUserById,
  useGetUsers,
  useUpdateUser,
} from "../../api/users";
import type {
  ColumnDef,
  PaginationConfig,
  TableHeader,
} from "../../components/ui/DynamicTable/types";
import DynamicButton from "../../components/ui/DynamicTable/DynamicButton";
import DynamicTable from "../../components/ui/DynamicTable/DynamicTable";
import DynamicModal from "../../components/ui/DynamicModal";
import { clientFields } from "../../constants/clientFields";
import toast from "react-hot-toast";

const UsersManagement: React.FC = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "update">("create");
  const [editingUser, setEditingUser] = useState<UpdateClientData | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const { data: fullUserData, isLoading: isUserLoading } = useGetUserById(
    selectedUserId ?? ""
  );
  const { data, isLoading } = useGetUsers();
  const createUserMutation = useCreateUser();
  const updateUserMutation = useUpdateUser();
  const users = data?.data?.users || [];
  const totalItems = data?.data?.count || 0;
  const paginatedData = users.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const columns: ColumnDef<Client>[] = [
    {
      key: "businessName",
      header: "Name",
      sortable: true,
      width: "w-1/6",
    },
    {
      key: "email",
      header: "Email",
      sortable: true,
      width: "w-1/4",
    },
    {
      key: "signupDate",
      header: "Join Date",
      sortable: true,
      width: "w-1/6",
      render: (row: Client) =>
        new Date(row.signupDate).toLocaleDateString("en-US", {
          month: "2-digit",
          day: "2-digit",
          year: "2-digit",
        }),
    },
    {
      key: "noOfCards",
      header: "No. of Cards",
      sortable: true,
      width: "w-1/6",
    },
    {
      key: "stateProvince",
      header: "State/Province",
      sortable: true,
      width: "w-1/6",
    },
  ];

  const actionsColumn: ColumnDef<Client> = {
    key: "actions" as keyof Client,
    header: "Action",
    width: "w-1/6",
    render: (row: Client) => (
      <DynamicButton
        label="Edit"
        onClick={() => {
          setModalMode("update");
          setSelectedUserId(row.id.toString());
          setIsModalOpen(true);
        }}
        variant="secondary"
        size="sm"
      />
    ),
  };

  const tableHeader: TableHeader = {
    title: "View All Clients",
    actions: [
      {
        label: "Add Customer",
        onClick: () => {
          setModalMode("create");
          setEditingUser(null);
          setIsModalOpen(true);
        },
        variant: "primary",
        icon: <Plus className="h-5 w-5" />,
      },
    ],
  };

  const paginationConfig: PaginationConfig = {
    currentPage,
    totalItems,
    itemsPerPage,
    onPageChange: setCurrentPage,
  };
  const handleSubmit = async (data: UpdateClientData) => {
    try {
      // --- separate custom fields into metadata ---
      const metadata: Record<string, string> = {};
      const filteredData: Record<string, unknown> = {};

      Object.entries(data).forEach(([key, value]) => {
        if (value === null || value === undefined || value === "") return;

        if (key.startsWith("custom_")) {
          metadata[key.replace("custom_", "")] = value;
        } else {
          filteredData[key] = value;
        }
      });

      // --- strip out fields that should NEVER be sent ---
      const disallowed = [
        "id",
        "isActive",
        "createdAt",
        "lastLoginAt",
        "emailVerifiedAt",
      ];
      disallowed.forEach((f) => delete filteredData[f]);

      // --- add role only when creating ---
      if (modalMode === "create") {
        filteredData.isActive = true;
        filteredData.role = "user";
      }

      // --- add metadata if exists ---
      if (Object.keys(metadata).length > 0) {
        filteredData.metadata = metadata;
      }

      if (modalMode === "update" && editingUser) {
        await updateUserMutation.mutateAsync({
          id: editingUser.id.toString(),
          updateData: filteredData as UpdateClientData,
        });
        setIsModalOpen(false);

        toast.success("User updated successfully");
      } else {
        await createUserMutation.mutateAsync(filteredData as CreateClientData);
        toast.success("User created successfully");
        setIsModalOpen(false);
      }
    } catch (err: unknown) {
      console.error("Error saving user:", err);

      let errorMessage = "Failed to save user";

      // If the error is a standard JS Error
      if (err instanceof Error) {
        errorMessage = err.message;
      }

      // If the error is likely an Axios error
      if (typeof err === "object" && err !== null) {
        const axiosError = err as { response?: { data?: UpdateClientData } };
        errorMessage =
          axiosError.response?.data?.error?.message ||
          axiosError.response?.data?.message ||
          errorMessage;
      }

      toast.error(errorMessage);
    }
  };
  useEffect(() => {
    if (fullUserData?.data) {
      setEditingUser(fullUserData?.data?.user as UpdateClientData);
    }
  }, [fullUserData]);

  const isSaving = createUserMutation.isPending || updateUserMutation.isPending;

  return (
    <div className="">
      <DynamicTable
        columns={columns}
        data={paginatedData}
        header={tableHeader}
        actions={actionsColumn}
        pagination={paginationConfig}
        loading={
          isLoading ||
          createUserMutation.isPending ||
          updateUserMutation.isPending
        }
        emptyMessage="No Clients found"
        headerType="primary"
      />

      <DynamicModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmit}
        title={modalMode === "create" ? "Add New User" : "Edit User"}
        fields={clientFields}
        initialData={modalMode === "create" ? {} : editingUser || {}}
        isSaving={isSaving}
        isLoading={isUserLoading}
      />
    </div>
  );
};

export default UsersManagement;
