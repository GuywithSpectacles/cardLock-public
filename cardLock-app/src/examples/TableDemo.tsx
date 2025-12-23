import React, { useState } from 'react';
import DynamicTable from '../components/ui/DynamicTable/DynamicTable';
import { type ColumnDef, type TableHeader, type PaginationConfig } from '../components/ui/DynamicTable/types';
import DynamicButton from '../components/ui/DynamicTable/DynamicButton';

// Sample Data Interface
interface Client {
    id: number;
    name: string;
    email: string;
    joinDate: string;
    numberOfCards: number;
    stateProvince: string;
}

const TableDemo: React.FC = () => {
    const [currentPage, setCurrentPage] = useState(1);
    const [loading, setLoading] = useState(false);

    const sampleData: Client[] = [
        { id: 1, name: 'Zoe Anderson', email: 'zoe.anderson@email.com', joinDate: '2023-01-15', numberOfCards: 25, stateProvince: 'Alberta' },
        { id: 2, name: 'Aaron Brown', email: 'aaron.b@company.net', joinDate: '2022-11-03', numberOfCards: 12, stateProvince: 'British Columbia' },
        { id: 3, name: 'Mia Chen', email: 'mia_chen@mail.org', joinDate: '2023-03-22', numberOfCards: 8, stateProvince: 'Ontario' },
        { id: 4, name: 'Xavier Davis', email: 'x.davis@example.com', joinDate: '2022-08-17', numberOfCards: 42, stateProvince: 'Quebec' },
        { id: 5, name: 'Olivia Evans', email: 'olivia.evans123@test.ca', joinDate: '2023-05-30', numberOfCards: 3, stateProvince: 'Alberta' },
        { id: 6, name: 'Noah Foster', email: 'n.foster@business.io', joinDate: '2022-12-10', numberOfCards: 31, stateProvince: 'Manitoba' },
        { id: 7, name: 'Emma Garcia', email: 'emma_g@service.com', joinDate: '2023-02-28', numberOfCards: 19, stateProvince: 'Saskatchewan' },
        { id: 8, name: 'Liam Hernandez', email: 'liam.h@network.org', joinDate: '2022-09-25', numberOfCards: 27, stateProvince: 'Ontario' },
        { id: 9, name: 'Sophia Iqbal', email: 's.iqbal@domain.com', joinDate: '2023-04-12', numberOfCards: 14, stateProvince: 'British Columbia' },
        { id: 10, name: 'Jacob Kim', email: 'jacob.kim@web.app', joinDate: '2022-10-05', numberOfCards: 36, stateProvince: 'Quebec' },
        { id: 11, name: 'Isabella Lee', email: 'isabella_lee@mail.co', joinDate: '2023-01-08', numberOfCards: 22, stateProvince: 'Alberta' },
        { id: 12, name: 'Ethan Martinez', email: 'e.martinez@connect.ca', joinDate: '2022-07-19', numberOfCards: 7, stateProvince: 'Ontario' },
        { id: 13, name: 'Charlotte Nguyen', email: 'charlotte.n@email.io', joinDate: '2023-06-14', numberOfCards: 45, stateProvince: 'British Columbia' },
        { id: 14, name: 'Michael O\'Connor', email: 'm.oconnor@service.net', joinDate: '2022-11-27', numberOfCards: 16, stateProvince: 'Quebec' },
        { id: 15, name: 'Amelia Patel', email: 'amelia.patel@web.org', joinDate: '2023-03-05', numberOfCards: 29, stateProvince: 'Alberta' },
        { id: 16, name: 'James Quinn', email: 'james_quinn@mail.com', joinDate: '2022-08-22', numberOfCards: 11, stateProvince: 'Ontario' },
        { id: 17, name: 'Harper Rivera', email: 'h.rivera@connect.com', joinDate: '2023-05-17', numberOfCards: 38, stateProvince: 'British Columbia' },
        { id: 18, name: 'Benjamin Smith', email: 'ben.smith@test.net', joinDate: '2022-12-30', numberOfCards: 5, stateProvince: 'Quebec' },
        { id: 19, name: 'Abigail Taylor', email: 'a.taylor@domain.org', joinDate: '2023-02-14', numberOfCards: 33, stateProvince: 'Alberta' },
        { id: 20, name: 'Daniel Underwood', email: 'd.underwood@email.ca', joinDate: '2022-09-08', numberOfCards: 20, stateProvince: 'Ontario' },
        { id: 21, name: 'Victoria Vance', email: 'victoria.vance@web.io', joinDate: '2023-04-25', numberOfCards: 9, stateProvince: 'British Columbia' },
        { id: 22, name: 'Matthew Wong', email: 'matt.wong@service.com', joinDate: '2022-10-18', numberOfCards: 41, stateProvince: 'Quebec' },
        { id: 23, name: 'Grace Xu', email: 'grace.xu@mail.net', joinDate: '2023-01-29', numberOfCards: 17, stateProvince: 'Alberta' },
        { id: 24, name: 'Samuel Young', email: 'sam.young@connect.org', joinDate: '2022-07-12', numberOfCards: 26, stateProvince: 'Ontario' },
        { id: 25, name: 'Chloe Zhang', email: 'chloe.z@domain.com', joinDate: '2023-06-07', numberOfCards: 13, stateProvince: 'British Columbia' },
        { id: 26, name: 'David Adams', email: 'david.adams@email.io', joinDate: '2022-11-14', numberOfCards: 34, stateProvince: 'Quebec' },
        { id: 27, name: 'Luna Baker', email: 'luna.baker@test.ca', joinDate: '2023-03-18', numberOfCards: 6, stateProvince: 'Alberta' },
        { id: 28, name: 'Andrew Carter', email: 'andrew.c@web.app', joinDate: '2022-08-05', numberOfCards: 28, stateProvince: 'Ontario' },
        { id: 29, name: 'Evelyn Diaz', email: 'evelyn.diaz@mail.org', joinDate: '2023-05-22', numberOfCards: 39, stateProvince: 'British Columbia' },
        { id: 30, name: 'Christopher Evans', email: 'chris.evans@service.com', joinDate: '2022-12-03', numberOfCards: 2, stateProvince: 'Quebec' },
        { id: 31, name: 'Sofia Fisher', email: 'sofia.fisher@connect.net', joinDate: '2023-02-25', numberOfCards: 23, stateProvince: 'Alberta' },
        { id: 32, name: 'Joshua Green', email: 'josh.green@domain.io', joinDate: '2022-09-30', numberOfCards: 15, stateProvince: 'Ontario' },
        { id: 33, name: 'Aria Hill', email: 'aria.hill@email.org', joinDate: '2023-04-08', numberOfCards: 44, stateProvince: 'British Columbia' },
        { id: 34, name: 'Ryan Irving', email: 'ryan.irving@web.com', joinDate: '2022-10-23', numberOfCards: 10, stateProvince: 'Quebec' },
        { id: 35, name: 'Scarlett Johnson', email: 'scarlett.j@test.net', joinDate: '2023-01-12', numberOfCards: 32, stateProvince: 'Alberta' },
        { id: 36, name: 'Nicholas King', email: 'nick.king@mail.ca', joinDate: '2022-07-28', numberOfCards: 4, stateProvince: 'Ontario' },
        { id: 37, name: 'Lily Lopez', email: 'lily.lopez@service.io', joinDate: '2023-06-19', numberOfCards: 37, stateProvince: 'British Columbia' },
        { id: 38, name: 'Alexander Moore', email: 'alex.moore@connect.org', joinDate: '2022-11-05', numberOfCards: 21, stateProvince: 'Quebec' },
        { id: 39, name: 'Hazel Nelson', email: 'hazel.nelson@domain.com', joinDate: '2023-03-30', numberOfCards: 18, stateProvince: 'Alberta' },
        { id: 40, name: 'William Owens', email: 'will.owens@email.net', joinDate: '2022-08-14', numberOfCards: 40, stateProvince: 'Ontario' },
        { id: 41, name: 'Zara Phillips', email: 'zara.phillips@web.org', joinDate: '2023-05-05', numberOfCards: 1, stateProvince: 'British Columbia' },
        { id: 42, name: 'John Quinn', email: 'john.quinn@test.com', joinDate: '2022-12-22', numberOfCards: 30, stateProvince: 'Quebec' },
        { id: 43, name: 'Penelope Roberts', email: 'penny.roberts@mail.io', joinDate: '2023-02-08', numberOfCards: 24, stateProvince: 'Alberta' },
        { id: 44, name: 'Thomas Scott', email: 'tom.scott@service.ca', joinDate: '2022-09-12', numberOfCards: 35, stateProvince: 'Ontario' },
        { id: 45, name: 'Eleanor Turner', email: 'eleanor.t@connect.com', joinDate: '2023-04-28', numberOfCards: 43, stateProvince: 'British Columbia' },
        { id: 46, name: 'Henry Underhill', email: 'henry.u@domain.net', joinDate: '2022-10-07', numberOfCards: 46, stateProvince: 'Quebec' },
        { id: 47, name: 'Mila Vance', email: 'mila.vance@email.org', joinDate: '2023-01-24', numberOfCards: 47, stateProvince: 'Alberta' },
        { id: 48, name: 'Charles Walker', email: 'charles.walker@web.io', joinDate: '2022-07-15', numberOfCards: 48, stateProvince: 'Ontario' },
        { id: 49, name: 'Ava Xavier', email: 'ava.xavier@test.org', joinDate: '2023-06-11', numberOfCards: 49, stateProvince: 'British Columbia' },
        { id: 50, name: 'Logan Young', email: 'logan.young@mail.com', joinDate: '2022-11-19', numberOfCards: 50, stateProvince: 'Quebec' }
    ];
    const itemsPerPage = 10;
    const paginatedData = sampleData.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    const columns: ColumnDef<Client>[] = [
        {
            key: 'name',
            header: 'Name',
            sortable: true,
            width: 'w-1/6'
        },
        {
            key: 'email',
            header: 'Email',
            sortable: true,
            width: 'w-1/4'
        },
        {
            key: 'joinDate',
            header: 'Join Date',
            sortable: true,
            width: 'w-1/6'
        },
        {
            key: 'numberOfCards',
            header: 'No. of Cards',
            sortable: true,
            width: 'w-1/6'
        },
        {
            key: 'stateProvince',
            header: 'State/Province',
            sortable: true,
            width: 'w-1/6'
        }
    ];

    const actionsColumn: ColumnDef<Client> = {
        key: 'actions' as keyof Client,  // Cast as needed since 'actions' isn't in Client
        header: 'Action',
        width: 'w-1/6',
        render: (row: Client) => (
            <DynamicButton
                label="Edit"
                onClick={() => alert(`Edit client ${row.name}`)}
                variant="secondary"
                size="sm"
            />
        )
    };

    const tableHeader: TableHeader = {
        title: 'View All Clients',
        actions: [
            {
                label: 'Add Customer',
                onClick: () => {
                    setLoading(true);
                    setTimeout(() => setLoading(false), 2000);
                },
                variant: 'primary',
            }
        ]
    };

    const paginationConfig: PaginationConfig = {
        currentPage,
        totalItems: sampleData.length,
        itemsPerPage,
        onPageChange: setCurrentPage
    };

    return (
        <div className="p-6 bg-gray-100 min-h-screen">
            <DynamicTable
                columns={columns}
                data={paginatedData}
                header={tableHeader}
                actions={actionsColumn}
                pagination={paginationConfig}
                loading={loading}
                emptyMessage="No clients found"
                className="max-w-7xl mx-auto"
            />
        </div>
    );
};

export default TableDemo;